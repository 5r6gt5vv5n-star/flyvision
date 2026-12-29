import "server-only";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { sessionKey } from "@/lib/admin-env";
import { prisma } from "@/lib/prisma";

type Login = "admin" | "backstage";
const limits = {
  admin: 10, backstage: 60, password: 5, chat: 60, room: 60, upload: 60,
  vote: 60, audience: 1200, ticket: 300,
};
type Scope = keyof typeof limits;

function digest(value: string) {
  return createHmac("sha256", sessionKey()).update("access:").update(value).digest("hex").slice(0, 24);
}

async function source() {
  const h = await headers();
  const ip = process.env.VERCEL === "1" ?
    (h.get("x-vercel-forwarded-for") || h.get("x-real-ip") || "").split(",")[0].trim() : "";
  return isIP(ip) ? ip : "shared";
}

// One atomic counter per minute and scope, shared by all server instances.
async function count(scope: Scope, identity: string) {
  const minute = Math.floor(Date.now() / 60000);
  const key = "rate:" + minute + ":" + scope + ":" + digest(minute + ":" + identity);
  const max = limits[scope];
  const [row] = await prisma.$queryRaw<{ hits: number }[]>`
    INSERT INTO "SiteSetting" ("key","value") VALUES (${key}, '1'::jsonb)
    ON CONFLICT ("key") DO UPDATE SET "value" =
      to_jsonb(LEAST(("SiteSetting"."value"::text)::int + 1, ${max + 2}::int))
    RETURNING ("value"::text)::int AS hits
  `;
  if (row.hits === 1 && Math.random() < 0.05) {
    await prisma.siteSetting.deleteMany({
      where: { key: { startsWith: "rate:", lt: "rate:" + (minute - 2) + ":" } },
    }).catch(() => {});
  }
  return { allowed: row.hits <= max, firstExcess: row.hits === max + 1 };
}

export async function throttle(scope: Exclude<Scope, Login>, identity?: string) {
  try {
    const result = await count(scope, identity ?? await source());
    if (result.allowed) return null;
    return NextResponse.json({ error: "Слишком много запросов. Повторите через минуту." }, {
      status: 429, headers: { "Retry-After": String(60 - Math.floor(Date.now()/1000)%60), "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Временно недоступно" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export async function loginAttempt(area: Login) {
  const ip = await source();
  const { allowed, firstExcess } = await count(area, ip);
  const tag = digest("login:" + new Date().toISOString().slice(0,10) + ":" + ip).slice(0,12);
  async function record(action: "success" | "failed" | "locked" | "limited") {
    await prisma.adminAuditLog.create({ data: {
      actorEmail: area === "admin" ? "Админка" : "Backstage", entity: "sign-in", action, entityId: tag,
    } });
    if (action === "success" || firstExcess) {
      await prisma.adminAuditLog.deleteMany({
        where: { entity: "sign-in", createdAt: { lt: new Date(Date.now() - 30 * 86400000) } },
      }).catch(() => {});
    }
  }
  if (firstExcess) await record("limited");
  return { allowed, record };
}
