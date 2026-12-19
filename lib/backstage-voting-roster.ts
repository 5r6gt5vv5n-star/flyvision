import type { Prisma } from "@prisma/client";
import { guestKey, isKnownGuest } from "./vote-results";
import { initialShowPlan, SHOW_PLAN_KEY, showPlanSchema } from "./show-plan";

const codes: Record<string, string> = {
  сша: "US",
  америка: "US",
  франция: "FR",
  грузия: "GE",
  испания: "ES",
  китай: "CN",
  беларусь: "BY",
  россия: "RU",
  греция: "GR",
  норвегия: "NO",
  usa: "US",
  france: "FR",
  georgia: "GE",
  spain: "ES",
  china: "CN",
  belarus: "BY",
  russia: "RU",
};
export function countryCode(country: string, explicit?: string | null) {
  return explicit && /^[A-Z]{2}$/.test(explicit)
    ? explicit
    : codes[country.toLowerCase().trim().split(/\s+/)[0]];
}

/** Import only information intended for the public roster; team members and notes stay private. */
export async function syncBackstageRoster(
  tx: Prisma.TransactionClient,
  eventId: string,
  slug: string,
) {
  if (slug !== "china-2027")
    throw Error("Рабочие номера Backstage относятся к China 2027.");
  const [acts, saved, existing] = await Promise.all([
    tx.backstageAct.findMany({
      where: { archived: false, deletedAt: null },
      orderBy: { title: "asc" },
    }),
    tx.siteSetting.findUnique({ where: { key: SHOW_PLAN_KEY } }),
    tx.participant.findMany({ where: { eventId, deletedAt: null } }),
  ]);
  const plan = showPlanSchema.safeParse(saved?.value ?? initialShowPlan());
  const ids = new Set<string>();
  for (const [index, act] of acts.entries()) {
    const code = countryCode(act.country, act.countryCode);
    if (!code) throw Error(`Укажите код страны в номере «${act.title}».`);
    const id = `backstage-${act.id}`;
    const match =
      existing.find((p) => p.id === id) ||
      existing.find(
        (p) =>
          p.name.trim() === act.title.trim() &&
          p.song.trim() === act.song.trim(),
      );
    const performance = plan.success
      ? plan.data.performances.find((p) => p.id === act.showPerformanceId)
      : undefined;
    const guest =
      act.guest ||
      !!performance?.guest ||
      isKnownGuest(act.title, slug) ||
      /\bguest\b|гость/i.test(act.country);
    const order =
      performance && plan.success
        ? plan.data.performances.indexOf(performance) + 1
        : index + 1;
    const data = {
      name: act.title.trim(),
      song: act.song.trim(),
      countryCode: code,
      visible: true,
      sortOrder: order,
      runningOrder: order,
    };
    const p = match
      ? await tx.participant.update({ where: { id: match.id }, data })
      : await tx.participant.upsert({
          where: { id },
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
  await tx.participant.updateMany({
    where: { eventId, id: { startsWith: "backstage-", notIn: [...ids] } },
    data: { visible: false },
  });
  return acts.length;
}
