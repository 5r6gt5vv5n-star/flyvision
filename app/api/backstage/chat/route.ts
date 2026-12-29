import { throttle } from "@/lib/access-control";
import { sameOrigin } from "@/lib/request-security";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { backstageSession } from "@/lib/backstage";
import { prisma } from "@/lib/prisma";

const messageId = z.string().min(1).max(100);
const emoji = z.enum(["👍", "❤️", "😂", "🎉", "🔥"]);
const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("send"),
    text: z.string().trim().min(1).max(2000),
    clientId: z.string().uuid(),
    replyToId: messageId.nullable(),
  }),
  z.object({ action: z.literal("edit"), id: messageId, text: z.string().trim().min(1).max(2000) }),
  z.object({ action: z.literal("delete"), id: messageId }),
  z.object({ action: z.literal("removeNotice"), id: messageId }),
  z.object({ action: z.literal("react"), id: messageId, emoji, active: z.boolean() }),
  z.object({ action: z.literal("receipt"), ids: z.array(messageId).max(100), read: z.boolean() }),
  z.object({ action: z.literal("typing"), active: z.boolean() }),
]);
const reply = (body: object, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
export async function GET(request: NextRequest) {
  const session = await backstageSession();
  if (!session) return reply({ error: "Доступ закрыт" }, 401);
  const before = request.nextUrl.searchParams.get("before");
  const messages = await prisma.teamMessage.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 51,
    ...(before ? { cursor: { id: before }, skip: 1 } : {}),
    include: {
      replyTo: { select: { author: true, text: true, deletedAt: true } },
      reactions: { select: { slotNumber: true, emoji: true } },
      receipts: { select: { slotNumber: true, readAt: true } },
    },
  });
  const typing = await prisma.teamPresence.findMany({
    where: { typingUntil: { gt: new Date() }, slotNumber: { not: session.number }, slot: { enabled: true } },
    select: { slot: { select: { nickname: true } } },
  });
  const unread = await prisma.teamMessage.count({
    where: {
      slotNumber: { not: session.number },
      deletedAt: null,
      receipts: { none: { slotNumber: session.number, readAt: { not: null } } },
    },
  });
  return reply({
    own: session.number,
    unread,
    typing: typing.map((t) => t.slot.nickname).filter(Boolean),
    messages: messages
      .slice(0, 50)
      .reverse()
      .map((m) => ({
        id: m.id,
        own: m.slotNumber === session.number,
        author: m.author,
        text: m.deletedAt ? "" : m.text,
        deleted: !!m.deletedAt,
        createdAt: m.createdAt.toISOString(),
        edited: !!m.editedAt,
        reply: m.replyTo
          ? { author: m.replyTo.author, text: m.replyTo.deletedAt ? "Сообщение удалено" : m.replyTo.text }
          : null,
        reactions: m.deletedAt
          ? []
          : m.reactions.map((r) => ({ emoji: r.emoji, own: r.slotNumber === session.number })),
        delivered: m.receipts.filter((r) => r.slotNumber !== m.slotNumber).length,
        read: m.receipts.filter((r) => r.slotNumber !== m.slotNumber && r.readAt).length,
      })),
    more: messages.length > 50,
  });
}
export async function POST(request: NextRequest) {
  const session = await backstageSession();
  if (!session) return reply({ error: "Доступ закрыт" }, 401);
  if (!sameOrigin(request)) return reply({ error: "Недопустимый запрос" }, 403);
  const limited = await throttle("chat", String(session.number));
  if (limited) return limited;
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return reply({ error: "Проверьте данные" }, 400);
  const data = parsed.data;
  try {
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT number FROM "BackstageSlot" WHERE number=${session.number} FOR UPDATE`;
      const slot = await tx.backstageSlot.findUnique({ where: { number: session.number } });
      if (!slot?.enabled || slot.version !== session.version) throw Error("access");
      if (data.action === "send") {
        const existing = await tx.teamMessage.findFirst({
          where: { slotNumber: session.number, clientId: data.clientId },
        });
        if (existing) return;
        const recent = await tx.teamMessage.count({
          where: { slotNumber: session.number, createdAt: { gt: new Date(Date.now() - 60000) } },
        });
        if (recent >= 30) throw Error("rate");
        if (
          data.replyToId &&
          !(await tx.teamMessage.findUnique({
            where: { id: data.replyToId, deletedAt: null },
            select: { id: true },
          }))
        )
          throw Error("invalid");
        await tx.teamMessage.create({
          data: {
            slotNumber: session.number,
            author: slot.nickname || "Участник",
            text: data.text,
            clientId: data.clientId,
            replyToId: data.replyToId,
          },
        });
        await tx.teamPresence.deleteMany({ where: { slotNumber: session.number } });
      }
      if (data.action === "edit") {
        const edited = await tx.teamMessage.updateMany({
          where: { id: data.id, slotNumber: session.number, deletedAt: null },
          data: { text: data.text, editedAt: new Date() },
        });
        if (!edited.count) throw Error("invalid");
      }
      if (data.action === "delete" || data.action === "removeNotice") {
        const where = { id: data.id, ...(session.number === 0 ? {} : { slotNumber: session.number }) };
        // Replies survive removal of the empty notice through ON DELETE SET NULL.
        const result =
          data.action === "removeNotice"
            ? await tx.teamMessage.deleteMany({ where: { ...where, deletedAt: { not: null } } })
            : await tx.teamMessage.updateMany({
                where: { ...where, deletedAt: null },
                data: { text: "", deletedAt: new Date() },
              });
        if (!result.count) throw Error("invalid");
      }
      if (data.action === "react") {
        const target = await tx.teamMessage.findFirst({ where: { id: data.id, deletedAt: null } });
        if (!target) throw Error("invalid");
        const identity = { messageId: data.id, slotNumber: session.number, emoji: data.emoji };
        if (data.active)
          await tx.teamReaction.upsert({
            where: { messageId_slotNumber_emoji: identity },
            create: identity,
            update: {},
          });
        else await tx.teamReaction.deleteMany({ where: identity });
      }
      if (data.action === "receipt") {
        const existing = await tx.teamMessage.findMany({
          where: { id: { in: data.ids }, slotNumber: { not: session.number } },
          select: { id: true },
        });
        const now = new Date();
        await tx.teamReceipt.createMany({
          data: existing.map((m) => ({
            messageId: m.id,
            slotNumber: session.number,
            ...(data.read ? { readAt: now } : {}),
          })),
          skipDuplicates: true,
        });
        if (data.read)
          await tx.teamReceipt.updateMany({
            where: { messageId: { in: existing.map((m) => m.id) }, slotNumber: session.number, readAt: null },
            data: { readAt: now },
          });
      }
      if (data.action === "typing") {
        if (data.active)
          await tx.teamPresence.upsert({
            where: { slotNumber: session.number },
            create: { slotNumber: session.number, typingUntil: new Date(Date.now() + 7000) },
            update: { typingUntil: new Date(Date.now() + 7000) },
          });
        else await tx.teamPresence.deleteMany({ where: { slotNumber: session.number } });
      }
    });
    return reply({ ok: true });
  } catch (e) {
    const code = e instanceof Error ? e.message : "";
    return reply(
      {
        error:
          code === "access"
            ? "Доступ закрыт"
            : code === "rate"
              ? "Слишком много сообщений. Подождите."
              : "Не удалось выполнить действие",
      },
      code === "access" ? 401 : code === "rate" ? 429 : 409,
    );
  }
}
