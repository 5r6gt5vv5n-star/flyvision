"use server";
import { loginAttempt } from "@/lib/access-control";
import { countryCode } from "@/lib/countries";
import argon2 from "argon2";
import {
  getConcertCategories,
  concertReadinessPrefix,
} from "@/lib/concert-readiness";
import { canAccessAct, getRoom } from "@/lib/rooms";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { backstageSession, lookup, setBackstageSession } from "@/lib/backstage";
import {
  LIBRARY_ID,
  withoutPerformance,
  initialShowPlan,
  SHOW_PLAN_KEY,
  showPlanSchema,
} from "@/lib/show-plan";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

const str = (f: FormData, k: string, max = 500) =>
  String(f.get(k) || "")
    .trim()
    .slice(0, max);
function refresh() {
  revalidatePath("/backstage");
  revalidatePath("/admin/backstage");
  revalidatePath("/admin/show");
}

export async function login(f: FormData) {
  const attempt = await loginAttempt("backstage");
  if (!attempt.allowed) redirect("/backstage?error=limit");
  const password = String(f.get("password") ?? ""),
    nick = str(f, "nickname", 40);
  if (!password || password.length > 200) {
    await attempt.record("failed");
    redirect("/backstage?error=1");
  }
  const slot = await prisma.backstageSlot.findUnique({
    where: { lookupHash: lookup(password) },
  });
  if (
    !slot?.enabled ||
    slot.number < 1 ||
    slot.number > 50 ||
    !slot.passwordHash ||
    !(await argon2.verify(slot.passwordHash, password))
  ) {
    await attempt.record("failed");
    redirect("/backstage?error=1");
  }
  if (!slot.nickname && !nick) redirect("/backstage?error=nickname");
  const updated = await prisma.backstageSlot.updateMany({
    where: { number: slot.number, version: slot.version, enabled: true },
    data: {
      lastLoginAt: new Date(),
      ...(!slot.nickname ? { nickname: nick } : {}),
    },
  });
  if (!updated.count) redirect("/backstage?error=1");
  await attempt.record("success");
  await setBackstageSession(slot.number, slot.version);
  refresh();
  redirect("/backstage");
}
export async function logout() {
  (await cookies()).delete("fv-backstage");
  redirect("/backstage");
}
export async function nickname(f: FormData) {
  const s = await backstageSession(),
    n = str(f, "nickname", 40);
  if (s && s.number !== 0 && n)
    await prisma.backstageSlot.updateMany({
      where: { number: s.number, version: s.version },
      data: { nickname: n },
    });
  refresh();
}
export async function progress(f: FormData) {
  const session = await backstageSession();
  if (
    !session ||
    str(f, "id") === LIBRARY_ID ||
    !(await canAccessAct(str(f, "id"), session.number))
  )
    return;
  const field = str(f, "field");
  if (!["music", "dance", "costume", "character"].includes(field)) return;
  const value = Number(f.get("value"));
  if (!Number.isInteger(value) || value < 0 || value > 100) return;
  const result = await prisma.backstageAct.updateMany({
    where: { id: str(f, "id"), archived: false, deletedAt: null },
    data: { [field]: value },
  });
  refresh();
  revalidatePath("/admin/readiness");
  return result.count === 1;
}
export async function concertProgress(f: FormData) {
  const session = await backstageSession();
  if (session?.number !== 0) return;
  const field = str(f, "field");
  if (
    !(await getConcertCategories()).some(
      (category) => category.key === field && category.enabled,
    )
  )
    return;
  const raw = f.get("value");
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) return;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0 || value > 100) return;
  const key = concertReadinessPrefix + field;
  await prisma.siteSetting.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
  refresh();
  revalidatePath("/china-2027");
  revalidatePath("/admin/readiness");
  return true;
}
async function currentPlan(tx: Prisma.TransactionClient) {
  const saved = await tx.siteSetting.findUnique({
    where: { key: SHOW_PLAN_KEY },
  });
  return showPlanSchema.parse(saved?.value ?? initialShowPlan());
}
async function writePlan(
  tx: Prisma.TransactionClient,
  plan: ReturnType<typeof initialShowPlan>,
) {
  const value = showPlanSchema.parse({ ...plan, revision: plan.revision + 1 });
  await tx.siteSetting.upsert({
    where: { key: SHOW_PLAN_KEY },
    create: { key: SHOW_PLAN_KEY, value },
    update: { value },
  });
}
export async function saveAct(f: FormData) {
  const session = await backstageSession();
  const id = str(f, "id");
  if (!session || id === LIBRARY_ID) return;
  const notes = {
    people: str(f, "people", 2000),
    description: str(f, "description", 2000),
  };
  const country = str(f, "country");
  const data = {
    title: str(f, "title"),
    country,
    song: str(f, "song"),
    countryCode: str(f, "countryCode", 2).toUpperCase() || countryCode(country) || null,
    guest: f.has("guest"),
    ...notes,
  };
  const error = await prisma.$transaction(
    async (tx) => {
      const current = id
        ? await tx.backstageAct.findFirst({
            where: { id, archived: false, deletedAt: null },
          })
        : null;
      if (id && (!current || !(await canAccessAct(id, session.number, tx))))
        return "access";
      if (current?.showPerformanceId && session.number !== 0) {
        await tx.backstageAct.update({ where: { id }, data: notes });
        return;
      }
      if (
        !data.title ||
        (data.countryCode && !/^[A-Z]{2}$/.test(data.countryCode))
      )
        return "fields";
      if (current && country !== current.country && data.countryCode === current.countryCode) {
        data.countryCode = countryCode(country) ?? data.countryCode;
      }
      const showPerformanceId = session.number === 0 && f.has("showPerformanceId")
        ? str(f, "showPerformanceId") || null
        : current?.showPerformanceId ?? null;
      if (showPerformanceId || current?.showPerformanceId) {
        const plan = await currentPlan(tx);
        if (showPerformanceId) {
          const p = plan.performances.find((x) => x.id === showPerformanceId);
          if (
            !p ||
            (await tx.backstageAct.findFirst({
              where: {
                showPerformanceId,
                id: { not: id },
                archived: false,
                deletedAt: null,
              },
            }))
          )
            return "link";
          p.title = [data.title, data.song].filter(Boolean).join(" — ");
          p.country = data.country;
          p.flag = data.countryCode ?? "";
          p.guest = data.guest;
          if (!showPlanSchema.safeParse(plan).success) return "fields";
        }
        await writePlan(tx, plan);
      }
      const record = { ...data, showPerformanceId };
      if (id) await tx.backstageAct.update({ where: { id }, data: record });
      else await tx.backstageAct.create({ data: record });
    },
    { isolationLevel: "Serializable" },
  );
  if (error) redirect("/backstage?section=acts&error=" + error);
  refresh();
}
export async function updateActStatus(action: string, f: FormData) {
  const session = await backstageSession();
  const id = str(f, "id");
  if (
    !session ||
    !id ||
    id === LIBRARY_ID ||
    !["restore", "archive", "delete"].includes(action)
  )
    return;
  const error = await prisma.$transaction(
    async (tx) => {
      const act = await tx.backstageAct.findUnique({ where: { id } });
      if (
        !act ||
        (session.number !== 0 &&
          (act.showPerformanceId || (await getRoom(id, tx))))
      )
        return "access";
      if (action === "restore") {
        await tx.backstageAct.update({
          where: { id },
          data: { archived: false, deletedAt: null, showPerformanceId: null },
        });
        return;
      }
      if (act.showPerformanceId) {
        const plan = await currentPlan(tx);
        if (plan.performances.length === 1) return "last";
        await writePlan(tx, withoutPerformance(plan, act.showPerformanceId));
      }
      await tx.backstageAct.update({
        where: { id },
        data: {
          showPerformanceId: null,
          ...(action === "delete"
            ? { deletedAt: new Date() }
            : { archived: true }),
        },
      });
    },
    { isolationLevel: "Serializable" },
  );
  if (error) redirect("/backstage?section=acts&error=" + error);
  refresh();
}
