import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { syncBackstageRoster } from "./backstage-voting-roster";
import {
  guestKey,
  isKnownGuest,
  makeResult,
  resultKey,
  resultSchema,
  rosterKey,
  rosterSchema,
  tiedLeaders,
  adjustmentKey,
  adjustmentSchema,
  type VotePerson,
} from "./vote-results";

async function totals(
  tx: Prisma.TransactionClient,
  votingId: string,
  roster: VotePerson[],
) {
  const [counts, saved] = await Promise.all([
    tx.vote.groupBy({
      by: ["participantId"],
      where: { votingId, confirmedAt: { not: null } },
      _count: { _all: true },
    }),
    tx.siteSetting.findUnique({ where: { key: adjustmentKey(votingId) } }),
  ]);
  const raw = Object.fromEntries(
    counts.map((c) => [c.participantId, c._count._all]),
  );
  const parsed = adjustmentSchema.safeParse(saved?.value);
  const adjustments = parsed.success ? parsed.data : {};
  return {
    raw,
    adjustments,
    counts: Object.fromEntries(
      roster.map((p) => [
        p.id,
        Math.max(0, (raw[p.id] ?? 0) + (adjustments[p.id] ?? 0)),
      ]),
    ),
  };
}

export async function changeVoting(form: FormData, actor: string) {
  const id = String(form.get("id") ?? ""),
    action = String(form.get("action") ?? "");
  try {
    await prisma.$transaction(
      async (tx) => {
        // The event and voting rows are locked in the same order for every control operation.
        await tx.$queryRaw`SELECT id FROM "Event" WHERE id=${id} FOR UPDATE`;
        let event = await tx.event.findUnique({
          where: { id },
          include: {
            participants: {
              where: { visible: true, deletedAt: null },
              orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
            },
          },
        });
        if (
          !event ||
          event.deletedAt ||
          !event.published ||
          event.status === "PAST"
        )
          throw Error("Этот выпуск недоступен для управления.");
        const current = await tx.voting.findUnique({ where: { eventId: id } });
        if (current)
          await tx.$queryRaw`SELECT id FROM "Voting" WHERE id=${current.id} FOR UPDATE`;
        const actual = current
          ? await tx.voting.findUnique({ where: { id: current.id } })
          : null;
        if (
          action === "SYNC" ||
          (action === "OPEN" &&
            event.slug === "china-2027" &&
            !event.participants.length &&
            (!actual || ["DRAFT", "SCHEDULED"].includes(actual.state)))
        ) {
          if (
            event.slug !== "china-2027" ||
            (actual && !["DRAFT", "SCHEDULED"].includes(actual.state))
          )
            throw Error("Список можно обновить до открытия голосования.");
          const imported = await syncBackstageRoster(tx, event.id, event.slug);
          if (action === "SYNC") {
            await tx.adminAuditLog.create({
              data: {
                actorEmail: actor,
                action,
                entity: "voting",
                entityId: id,
                details: { imported },
              },
            });
            return;
          }
          event = await tx.event.findUniqueOrThrow({
            where: { id },
            include: {
              participants: {
                where: { visible: true, deletedAt: null },
                orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
              },
            },
          });
        }
        const guestSettings = await tx.siteSetting.findMany({
          where: { key: { in: event.participants.map((p) => guestKey(p.id)) } },
        });
        const guests = new Set(
          guestSettings.filter((g) => g.value === true).map((g) => g.key),
        );
        const eligible = event.participants
          .filter(
            (p) =>
              !guests.has(guestKey(p.id)) && !isKnownGuest(p.name, event.slug),
          )
          .map((p) => ({
            id: p.id,
            name: p.name,
            song: p.song,
            countryCode: p.countryCode,
            photoUrl: p.photoUrl,
          }));
        const put = async (key: string, value: Prisma.InputJsonValue) =>
          tx.siteSetting.upsert({
            where: { key },
            create: { key, value },
            update: { value },
          });
        const savedRoster = actual
          ? await tx.siteSetting.findUnique({
              where: { key: rosterKey(actual.id) },
            })
          : null;
        const parsedRoster = rosterSchema.safeParse(savedRoster?.value);
        const roster = parsedRoster.success ? parsedRoster.data.filter(p => !guests.has(guestKey(p.id)) && !isKnownGuest(p.name, event.slug)) : eligible;
        const savedResult = actual
          ? await tx.siteSetting.findUnique({
              where: { key: resultKey(actual.id) },
            })
          : null;
        const parsedResult = resultSchema.safeParse(savedResult?.value);
        const result = parsedResult.success ? parsedResult.data : null;
        const reason = String(form.get("reason") ?? "")
          .trim()
          .slice(0, 1000);
        let details: Prisma.InputJsonObject = {};
        if (action === "RESET" && actual) {
          const votes = await tx.vote.count({ where: { votingId: actual.id } });
          await tx.siteSetting.deleteMany({ where: { OR: [
            { key: rosterKey(actual.id) },
            { key: adjustmentKey(actual.id) },
            { key: resultKey(actual.id) },
            { key: { startsWith: resultKey(actual.id) + ":version:" } },
          ] } });
          await tx.voting.delete({ where: { id: actual.id } });
          const reset = await tx.voting.create({ data: { eventId: id, state: "DRAFT", verification: "BROWSER" } });
          if (event.status === "LIVE") await tx.event.update({ where: { id }, data: { status: "UPCOMING" } });
          details = { previousVotingId: actual.id, newVotingId: reset.id, deletedVotes: votes, previousState: actual.state };
        } else if (
          action === "OPEN" &&
          (!actual || ["DRAFT", "SCHEDULED", "CLOSED"].includes(actual.state))
        ) {
          const reopening = actual?.state === "CLOSED";
          const people = reopening ? roster : eligible;
          if (reopening && actual && result) {
            const count = await totals(tx, actual.id, people);
            await put(
              adjustmentKey(actual.id),
              Object.fromEntries(
                result.rows.map((p) => [
                  p.id,
                  p.count - (count.raw[p.id] ?? 0),
                ]),
              ),
            );
          }
          if (!people.length)
            throw Error("Сначала добавьте конкурсантов в выпуск.");
          const other = await tx.voting.findFirst({
            where: {
              eventId: { not: id },
              state: { in: ["OPEN", "CLOSED", "RESULTS"] },
              event: { status: "LIVE", published: true, deletedAt: null },
            },
          });
          if (other) throw Error("Другой выпуск уже находится в эфире.");
          await tx.event.update({ where: { id }, data: { status: "LIVE" } });
          const data = {
            state: "OPEN" as const,
            verification: "BROWSER",
            opensAt: new Date(),
            closesAt: null,
            resultsPublishedAt: null,
            showVoteCounts: false,
          };
          const voting = actual
            ? await tx.voting.update({ where: { id: actual.id }, data })
            : await tx.voting.create({ data: { eventId: id, ...data } });
          await put(rosterKey(voting.id), people);
        } else if (actual && action === "CLOSED" && actual.state === "OPEN") {
          const count = await totals(tx, actual.id, roster);
          await put(
            resultKey(actual.id),
            makeResult(roster, count.counts, (result?.version ?? 0) + 1),
          );
          await tx.voting.update({
            where: { id: actual.id },
            data: {
              state: "CLOSED",
              closesAt: new Date(),
              resultsPublishedAt: null,
              showVoteCounts: false,
            },
          });
        } else if (
          actual &&
          action === "ADJUST" &&
          ["OPEN", "CLOSED", "RESULTS"].includes(actual.state)
        ) {
          const person = roster.find((p) => p.id === form.get("participant"));
          const delta = Number(form.get("delta"));
          if (
            !person ||
            !reason ||
            !Number.isSafeInteger(delta) ||
            delta === 0 ||
            Math.abs(delta) > 10000000
          )
            throw Error(
              "Выберите участника, количество и основание изменения.",
            );
          const count = await totals(tx, actual.id, roster);
          // Existing official versions can contain corrections made by older releases.
          const base =
            actual.state === "OPEN"
              ? count.counts
              : result
                ? Object.fromEntries(result.rows.map((p) => [p.id, p.count]))
                : count.counts;
          const nextCount = (base[person.id] ?? 0) + delta;
          if (nextCount < 0 || nextCount > 10000000)
            throw Error(
              "Итоговое количество голосов должно быть от 0 до 10 000 000.",
            );
          const changed = { ...base, [person.id]: nextCount };
          const adjustments = Object.fromEntries(
            roster.map((p) => [
              p.id,
              (changed[p.id] ?? 0) - (count.raw[p.id] ?? 0),
            ]),
          );
          await put(adjustmentKey(actual.id), adjustments);
          if (actual.state !== "OPEN") {
            if (result)
              await put(
                resultKey(actual.id) + ":version:" + result.version,
                result,
              );
            const next = makeResult(
              roster,
              changed,
              (result?.version ?? 0) + 1,
            );
            if (actual.state === "RESULTS" && !next.winnerId)
              await tx.voting.update({
                where: { id: actual.id },
                data: {
                  state: "CLOSED",
                  resultsPublishedAt: null,
                  showVoteCounts: false,
                },
              });
            await put(resultKey(actual.id), next);
          }
          details = {
            participantId: person.id,
            delta,
            reason,
            previous: base[person.id] ?? 0,
            count: nextCount,
          };
        } else if (
          actual &&
          action === "JURY" &&
          actual.state === "CLOSED" &&
          result
        ) {
          const winnerId = String(form.get("winner") ?? "");
          if (!reason || !tiedLeaders(result).some((p) => p.id === winnerId))
            throw Error("Укажите подтверждённое решение жюри.");
          await put(resultKey(actual.id), {
            ...result,
            winnerId,
            juryReason: reason,
          });
          details = { winnerId, reason };
        } else if (
          actual &&
          ["RESULTS", "COUNTDOWN"].includes(action) &&
          actual.state === "CLOSED"
        ) {
          if (!result?.winnerId)
            throw Error("Подтвердите победителя по решению жюри.");
          const seconds =
            action === "RESULTS" ? 0 : Number(form.get("seconds"));
          if (!Number.isInteger(seconds) || seconds < 0 || seconds > 600)
            throw Error("Укажите продолжительность отсчёта до 600 секунд.");
          await tx.voting.update({
            where: { id: actual.id },
            data: {
              state: "RESULTS",
              resultsPublishedAt: new Date(Date.now() + seconds * 1000),
              showVoteCounts: true,
            },
          });
        } else if (actual && action === "HIDE" && actual.state === "RESULTS") {
          await tx.voting.update({
            where: { id: actual.id },
            data: {
              state: "CLOSED",
              resultsPublishedAt: null,
              showVoteCounts: false,
            },
          });
        } else
          throw Error("Состояние голосования изменилось. Обновите страницу.");
        await tx.adminAuditLog.create({
          data: {
            actorEmail: actor,
            action,
            entity: "voting",
            entityId: id,
            details,
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
    return "";
  } catch (error) {
    return error instanceof Error
      ? error.message.slice(0, 220)
      : "Не удалось сохранить состояние.";
  }
}

export async function votingControlData() {
  const events = await prisma.event.findMany({
    where: { published: true, deletedAt: null },
    include: {
      voting: true,
      participants: {
        where: { visible: true, deletedAt: null },
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      },
    },
    orderBy: { year: "desc" },
  });
  return Promise.all(
    events.map(async (event) => {
      const voting = event.voting;
      if (!voting) return { event, voting, rows: [], result: null };
      const [saved, guestSettings, snapshot] = await Promise.all([
        prisma.siteSetting.findUnique({ where: { key: rosterKey(voting.id) } }),
        prisma.siteSetting.findMany({
          where: { key: { in: event.participants.map((p) => guestKey(p.id)) } },
        }),
        prisma.siteSetting.findUnique({ where: { key: resultKey(voting.id) } }),
      ]);
      const roster = rosterSchema.safeParse(saved?.value),
        parsed = resultSchema.safeParse(snapshot?.value);
      const guests = new Set(
        guestSettings.filter((g) => g.value === true).map((g) => g.key),
      );
      const people = roster.success
        ? roster.data.filter(p => !guests.has(guestKey(p.id)) && !isKnownGuest(p.name, event.slug))
        : event.participants
            .filter(
              (p) =>
                !guests.has(guestKey(p.id)) &&
                !isKnownGuest(p.name, event.slug),
            )
            .map((p) => ({
              id: p.id,
              name: p.name,
              song: p.song,
              countryCode: p.countryCode,
              photoUrl: p.photoUrl,
            }));
      const count = await totals(prisma, voting.id, people);
      const result = parsed.success ? parsed.data : null;
      const rows = people
        .map((p) => {
          const official =
            voting.state !== "OPEN"
              ? result?.rows.find((r) => r.id === p.id)?.count
              : undefined;
          const raw = count.raw[p.id] ?? 0;
          const total = official ?? count.counts[p.id] ?? 0;
          return { ...p, raw, adjustment: total - raw, count: total };
        })
        .sort((a, b) => b.count - a.count);
      return { event, voting, rows, result };
    }),
  );
}
