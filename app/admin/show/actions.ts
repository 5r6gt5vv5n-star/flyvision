"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { SHOW_PLAN_KEY, showPlanSchema } from "@/lib/show-plan";

export async function saveShowPlan(input: unknown) {
  const admin = await requireAdmin();
  const result = showPlanSchema.safeParse(input);
  if (!result.success) return { ok:false as const, error: result.error.issues[0]?.message ?? "Некорректный план." };
  const plan = result.data;
  const next = { ...plan, revision: plan.revision+1 };
  try {
    await prisma.$transaction(async tx => {
      const current = await tx.siteSetting.findUnique({where:{key:SHOW_PLAN_KEY}});
      if (current) {
        const previous = showPlanSchema.parse(current.value);
        if (previous.revision !== plan.revision) throw new Error("CONFLICT");
        await tx.siteSetting.update({where:{key:SHOW_PLAN_KEY},data:{value:next}});
      } else {
        if (plan.revision !== 0) throw new Error("CONFLICT");
        await tx.siteSetting.create({data:{key:SHOW_PLAN_KEY,value:next}});
      }
      await tx.adminAuditLog.create({data:{actorEmail:admin.email,action:"UPDATE",entity:"ShowPlan",entityId:"china-2027",details:{revision:next.revision}}});
    },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
    revalidatePath("/backstage");
    return {ok:true as const, revision:next.revision};
  } catch (error) {
    if (error instanceof Error && (error.message==="CONFLICT" || ("code" in error && (error.code==="P2034" || error.code==="P2002")))) return {ok:false as const,error:"План изменён в другой сессии. Обновите страницу перед повторным сохранением."};
    return {ok:false as const,error:"Не удалось сохранить план. Изменения остались на экране."};
  }
}
