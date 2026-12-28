import type { Prisma } from "@prisma/client";
import { guestKey } from "./vote-results";
import {
  LIBRARY_ID,
  inShowOrder,
  initialShowPlan,
  SHOW_PLAN_KEY,
  showPlanSchema,
} from "./show-plan";
import { countryCode } from "./countries";
export { countryCode };

/** Private preview. Do not copy contact details, cast notes or audio to the roster. */
export async function backstageRoster(tx: Prisma.TransactionClient) {
  const [acts, saved] = await Promise.all([
    tx.backstageAct.findMany({
      where: { id: { not: LIBRARY_ID }, archived: false, deletedAt: null },
      orderBy: [{ title: "asc" }, { id: "asc" }],
      select: {
        id: true,
        title: true,
        song: true,
        country: true,
        countryCode: true,
        showPerformanceId: true,
        guest: true,
      },
    }),
    tx.siteSetting.findUnique({ where: { key: SHOW_PLAN_KEY } }),
  ]);
  const plan = showPlanSchema.parse(saved?.value ?? initialShowPlan());
  return inShowOrder(acts, plan).map((act, index) => {
    const performance = plan.performances.find(
      (p) => p.id === act.showPerformanceId,
    );
    return {
      id: `backstage-${act.id}`,
      name: act.title.trim(),
      song: act.song.trim(),
      countryCode: countryCode(act.country, act.countryCode) ?? "",
      guest: performance?.guest ?? act.guest,
      sortOrder: index + 1,
      runningOrder: index + 1,
    };
  });
}

/** A ballot needs participant IDs, but only explicit publication makes cards visible. */
export async function syncBackstageRoster(
  tx: Prisma.TransactionClient,
  eventId: string,
  slug: string,
  mode: "ballot" | "publish",
) {
  if (slug !== "china-2027")
    throw Error("Рабочие номера Backstage относятся к China 2027.");
  const roster = await backstageRoster(tx);
  if (!roster.length) throw Error("В Backstage пока нет номеров.");
  const existing = await tx.participant.findMany({
    where: { eventId, deletedAt: null },
  });
  const ids = new Set<string>();
  for (const { id, guest, ...item } of roster) {
    if (!item.countryCode)
      throw Error(`Укажите код страны в номере «${item.name}».`);
    const match =
      existing.find((p) => p.id === id) ||
      existing.find(
        (p) =>
          !p.id.startsWith("backstage-") &&
          !ids.has(p.id) &&
          p.name.trim() === item.name &&
          p.song.trim() === item.song,
      );
    const data = { ...item, visible: mode === "publish" };
    const p = await tx.participant.upsert({
      where: { id: match?.id ?? id },
      create: { id, eventId, ...data },
      update: { ...data, deletedAt: null },
    });
    ids.add(p.id);
    await tx.siteSetting.upsert({
      where: { key: guestKey(p.id) },
      create: { key: guestKey(p.id), value: guest },
      update: { value: guest },
    });
  }
  if (mode === "publish") {
    await tx.participant.updateMany({
      where: { eventId, id: { startsWith: "backstage-", notIn: [...ids] } },
      data: { visible: false },
    });
  }
  return [...ids];
}
