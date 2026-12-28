"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-auth";
import { maps, type Atlas } from "@/lib/atlas";
import { atlasKey, point, readAtlas, settings } from "@/lib/atlas-server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
export async function publishAtlas(input: Atlas, revision: string) {
  const admin = await requireAdmin();
  const scope = input.scope;
  if (!Object.hasOwn(maps, scope)) return "Неизвестная карта.";
  const parsed = z.array(point).max(300).safeParse(input.points);
  if (!parsed.success)
    return "Проверьте название, код страны, координаты и ссылки. Используйте адреса внутри сайта, начиная с /.";
  const current = await readAtlas(scope, true);
  if (current.revision !== revision)
    return "Карта или состав изменились. Обновите страницу перед сохранением.";
  const ids = new Set(parsed.data.map((p) => p.id));
  if (
    ids.size !== parsed.data.length ||
    current.base.some((p) => !ids.has(p.id))
  )
    return "Проверьте список точек.";
  const changes = parsed.data
    .map((p) => {
      const original = current.base.find((b) => b.id === p.id);
      if (!original) return p;
      return Object.fromEntries(
        Object.entries(p).filter(
          ([k, v]) => k === "id" || v !== original[k as keyof typeof original],
        ),
      );
    })
    .filter((p) => Object.keys(p).length > 1);
  const data = settings.safeParse({ ...input, changes });
  if (!data.success) return "Проверьте цвет и скорость вращения.";
  const key = atlasKey(scope),
    value = JSON.parse(JSON.stringify(data.data));
  await prisma.$transaction([
    prisma.siteSetting.upsert({
      where: { key },
      create: { key, value },
      update: { value },
    }),
    prisma.adminAuditLog.create({
      data: {
        actorEmail: admin.email,
        action: "map-update",
        entity: "atlas",
        entityId: scope,
        details: { points: ids.size },
      },
    }),
  ]);
  for (const path of [
    "/admin/maps",
    "/journey",
    "/flyvision-2026/map",
    "/flyvision-2026/groups",
    "/china-2027/participants",
    "/china-2027/guests",
  ])
    revalidatePath(path);
  return "";
}
