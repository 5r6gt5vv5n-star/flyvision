import { LIBRARY_ID } from "@/lib/show-plan";
import { sameOrigin } from "@/lib/request-security";
import { NextRequest, NextResponse } from "next/server";
import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { stat, unlink } from "node:fs/promises";
import { materialAccess, materialPath } from "@/lib/private-material";
import { canAccessAct } from "@/lib/rooms";
import { prisma } from "@/lib/prisma";
import {
  deleteCloudFile,
  getCloudFile,
  isCloudStorageKey,
} from "@/lib/object-storage";

const response = (body: object, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await materialAccess();
  if (!access) return response({ error: "Доступ закрыт" }, 401);
  const { id } = await params;
  const material = await prisma.backstageMaterial.findUnique({ where: { id } });
  if (
    !material ||
    (access.member &&
      !(await canAccessAct(material.actId, access.member.number)))
  )
    return response({ error: "Файл не найден" }, 404);
  try {
    const play =
      request.nextUrl.searchParams.has("play") &&
      /^audio\/(mpeg|mp4|wav|x-wav)$/.test(material.mediaType);
    const headers = new Headers({
      "Content-Type": play ? material.mediaType : "application/octet-stream",
      "Content-Disposition":
        (play ? "inline" : "attachment") +
        "; filename*=UTF-8''" +
        encodeURIComponent(material.name),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Accept-Ranges": "bytes",
    });
    const size = material.bytes;
    let start = 0,
      end = size - 1;
    const range = request.headers.get("range");
    if (range) {
      const parts = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (parts) {
        start = parts[1]
          ? Number(parts[1])
          : Math.max(size - Number(parts[2]), 0);
        if (parts[1] && parts[2]) end = Math.min(end, Number(parts[2]));
      }
      if (!parts || start > end || start >= size)
        return new NextResponse(null, {
          status: 416,
          headers: { "Content-Range": "bytes */" + size },
        });
      headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    }
    headers.set("Content-Length", String(end - start + 1));
    const key = material.storageKey;
    let stream;
    if (isCloudStorageKey(key)) {
      stream = await getCloudFile(
        "material",
        key,
        range ? `bytes=${start}-${end}` : undefined,
      );
    } else {
      const file = materialPath(key);
      if ((await stat(file)).size !== size) throw Error();
      stream = Readable.toWeb(
        createReadStream(file, { start, end }),
      ) as ReadableStream<Uint8Array>;
    }
    return new NextResponse(stream, { status: range ? 206 : 200, headers });
  } catch {
    return response({ error: "Файл не найден" }, 404);
  }
}
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await materialAccess();
  if (!access) return response({ error: "Доступ закрыт" }, 401);
  if (!sameOrigin(request))
    return response({ error: "Недопустимый запрос" }, 403);
  const { id } = await params;
  try {
    const material = await prisma.$transaction(async (tx) => {
      const item = await tx.backstageMaterial.findUnique({ where: { id } });
      if (
        !item ||
        (access.member &&
          (item.actId === LIBRARY_ID ||
            !(await canAccessAct(item.actId, access.member.number, tx))))
      )
        throw Error();
      await tx.$queryRaw`SELECT id FROM "BackstageAct" WHERE id=${item.actId} FOR UPDATE`;
      if (
        !(await tx.backstageAct.findFirst({
          where: { id: item.actId, archived: false, deletedAt: null },
        }))
      )
        throw Error();
      return tx.backstageMaterial.delete({ where: { id } });
    });
    if (isCloudStorageKey(material.storageKey))
      await deleteCloudFile("material", material.storageKey).catch(() => {});
    else await unlink(materialPath(material.storageKey)).catch(() => {});
    return response({ ok: true });
  } catch {
    return response({ error: "Файл не найден или номер в архиве" }, 409);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await materialAccess())?.admin || !sameOrigin(request))
    return response({ error: "Доступ закрыт" }, 403);
  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (typeof body?.actId !== "string" || body.actId.length > 100)
    return response({ error: "Укажите номер" }, 400);
  const moved = await prisma.$transaction(async (tx) => {
    if (
      !(await tx.backstageAct.findFirst({
        where: { id: body.actId, deletedAt: null, archived: false },
      }))
    )
      return false;
    return (
      (
        await tx.backstageMaterial.updateMany({
          where: { id, act: { deletedAt: null, archived: false } },
          data: { actId: body.actId },
        })
      ).count > 0
    );
  });
  return response({ ok: moved }, moved ? 200 : 409);
}
