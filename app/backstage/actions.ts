"use server";
import argon2 from "argon2";
import { getConcertCategories, concertReadinessPrefix } from "@/lib/concert-readiness";
import {canAccessAct,getRoom} from "@/lib/rooms";
import { prisma } from "@/lib/prisma";
import { isKnownGuest } from "@/lib/vote-results";
import { backstageSession, lookup, setBackstageSession } from "@/lib/backstage";
import {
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
}

export async function login(f: FormData) {
  const password = str(f, "password", 200),
    nick = str(f, "nickname", 40);
  const slot = await prisma.backstageSlot.findUnique({
    where: { lookupHash: lookup(password) },
  });
  if (
    !slot?.enabled ||
    slot.number < 1 ||
    slot.number > 50 ||
    !slot.passwordHash ||
    !(await argon2.verify(slot.passwordHash, password))
  )
    redirect("/backstage?error=1");
  if (!slot.nickname && !nick) redirect("/backstage?error=nickname");
  const updated = await prisma.backstageSlot.updateMany({
    where: { number: slot.number, version: slot.version, enabled: true },
    data: {
      lastLoginAt: new Date(),
      ...(!slot.nickname ? { nickname: nick } : {}),
    },
  });
  if (!updated.count) redirect("/backstage?error=1");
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
  const session=await backstageSession();
  if(!session||!await canAccessAct(str(f,"id"),session.number))return;
  const field = str(f, "field");
  if (!["music", "dance", "costume", "character"].includes(field)) return;
  const value = Number(f.get("value"));
  if (!Number.isInteger(value) || value < 0 || value > 100) return;
  await prisma.backstageAct.updateMany({
    where: { id: str(f, "id"), archived: false, deletedAt: null },
    data: { [field]: value },
  });
  refresh();
}
export async function concertProgress(f: FormData) {
  const session = await backstageSession();
  if (session?.number !== 0) return;
  const field = str(f, "field");
  if (!(await getConcertCategories()).some(category => category.key === field && category.enabled)) return;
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
}
export async function saveAct(f: FormData) {
  const session=await backstageSession();
  if(!session)return;
  const id=str(f,"id");
  if(id&&!await canAccessAct(id,session.number))return;
  const showPerformanceId = str(f, "showPerformanceId") || null;
  const data = {
    title: str(f, "title"),
    country: str(f, "country"),
    song: str(f, "song"),
    people: str(f, "people", 2000),
    description: str(f, "description", 2000),
    showPerformanceId,
    guest: f.get("guest") === "on" || isKnownGuest(str(f, "title"), "china-2027"),
    countryCode: str(f, "countryCode", 2).toUpperCase() || null,
  };
  if (!data.title || (data.countryCode && !/^[A-Z]{2}$/.test(data.countryCode)))
    return;
  if (showPerformanceId) {
    const saved = await prisma.siteSetting.findUnique({
      where: { key: SHOW_PLAN_KEY },
    });
    const plan = showPlanSchema.safeParse(saved?.value ?? initialShowPlan());
    if (
      !plan.success ||
      !plan.data.performances.some((p) => p.id === showPerformanceId)
    )
      return;
  }
  if (id)
    await prisma.backstageAct.updateMany({
      where: { id, deletedAt: null, archived: false },
      data,
    });
  else await prisma.backstageAct.create({ data });
  refresh();
}
export async function updateActStatus(action: string, f: FormData) {
  const session=await backstageSession();
  if(!session)return;
  const id=str(f,"id");
  if(session.number!==0&&await getRoom(id))return;
  if (!id) return;
  if (action === "delete")
    await prisma.backstageAct.updateMany({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date() },
    });
  if (action === "restore")
    await prisma.backstageAct.updateMany({
      where: { id },
      data: { archived: false, deletedAt: null },
    });
  if (action === "archive")
    await prisma.backstageAct.updateMany({
      where: { id, deletedAt: null },
      data: { archived: true },
    });
  refresh();
}
