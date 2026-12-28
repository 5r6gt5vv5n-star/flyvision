"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import {
  initialShowPlan,
  LIBRARY_ID,
  splitTitle,
  SHOW_PLAN_KEY,
  showPlanSchema,
} from "@/lib/show-plan";

export async function saveShowPlan(input: unknown) {
  const admin = await requireAdmin();
  const result = showPlanSchema.safeParse(input);
  if (!result.success)
    return {
      ok: false as const,
      error: result.error.issues[0]?.message ?? "Некорректный план.",
    };
  const plan = result.data;
  const next = { ...plan, revision: plan.revision + 1 };
  try {
    await prisma.$transaction(
      async (tx) => {
        const current = await tx.siteSetting.findUnique({
          where: { key: SHOW_PLAN_KEY },
        });
        const previous = showPlanSchema.parse(
          current?.value ?? initialShowPlan(),
        );
        if (current) {
          if (previous.revision !== plan.revision) throw new Error("CONFLICT");
          await tx.siteSetting.update({
            where: { key: SHOW_PLAN_KEY },
            data: { value: next },
          });
        } else {
          if (plan.revision !== 0) throw new Error("CONFLICT");
          await tx.siteSetting.create({
            data: { key: SHOW_PLAN_KEY, value: next },
          });
        }
        const acts = await tx.backstageAct.findMany({
          where: { archived: false, deletedAt: null, id: { not: LIBRARY_ID } },
        });
        const claimed = new Set<string>();
        for (const p of plan.performances) {
          const before = previous.performances.find((x) => x.id === p.id);
          const linked = acts.find((a) => a.showPerformanceId === p.id);
          const act =
            linked ??
            (!before && p.sourceActId
              ? acts.find((a) => a.id === p.sourceActId && !a.showPerformanceId)
              : undefined);
          if (!before && p.sourceActId && !act) throw Error("CONFLICT");
          const identity = splitTitle(p.title);
          const countryCode = /^[A-Z]{2}$/.test(p.flag) ? p.flag : null;
          if (act) {
            if (claimed.has(act.id)) throw Error("CONFLICT");
            claimed.add(act.id);
            if (
              before &&
              before.title === p.title &&
              before.country === p.country &&
              before.flag === p.flag &&
              before.guest === p.guest
            )
              continue;
            await tx.backstageAct.update({
              where: { id: act.id },
              data: {
                showPerformanceId: p.id,
                ...(before?.title !== p.title ? identity : {}),
                ...(before?.country !== p.country
                  ? { country: p.country }
                  : {}),
                ...(before?.flag !== p.flag ? { countryCode } : {}),
                guest: p.guest,
              },
            });
          } else if (!before) {
            await tx.backstageAct.create({
              data: {
                ...identity,
                country: p.country,
                countryCode,
                guest: p.guest,
                showPerformanceId: p.id,
              },
            });
          }
        }
        const removed = previous.performances
          .filter((p) => !plan.performances.some((x) => x.id === p.id))
          .map((p) => p.id);
        if (removed.length)
          await tx.backstageAct.updateMany({
            where: { showPerformanceId: { in: removed }, deletedAt: null },
            data: { archived: true, showPerformanceId: null },
          });
        await tx.adminAuditLog.create({
          data: {
            actorEmail: admin.email,
            action: "UPDATE",
            entity: "ShowPlan",
            entityId: "china-2027",
            details: { revision: next.revision },
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
    revalidatePath("/backstage");
    revalidatePath("/admin/show");
    revalidatePath("/admin/backstage");
    return { ok: true as const, revision: next.revision };
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === "CONFLICT" ||
        ("code" in error && (error.code === "P2034" || error.code === "P2002")))
    )
      return {
        ok: false as const,
        error:
          "План изменён в другой сессии. Обновите страницу перед повторным сохранением.",
      };
    return {
      ok: false as const,
      error: "Не удалось сохранить план. Изменения остались на экране.",
    };
  }
}
