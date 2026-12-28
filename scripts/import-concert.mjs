import { PrismaClient } from "@prisma/client";
import {
  copyFile,
  mkdir,
  readFile,
  stat,
  unlink,
  chmod,
  constants,
} from "node:fs/promises";
import { randomUUID, createHash } from "node:crypto";
import path from "node:path";
import {
  initialShowPlan,
  LIBRARY_ID,
  SHOW_PLAN_KEY,
  showPlanSchema,
  splitTitle,
} from "../lib/show-plan.ts";

const source = path.resolve(process.argv[2] || "FLYVISION_2027_V4");
const dest = path.resolve(
  process.env.PRIVATE_MEDIA_DIR || ".flyvision-private",
);
if (
  !["localhost", "127.0.0.1"].includes(
    new URL(process.env.DATABASE_URL).hostname,
  )
)
  throw Error("Импорт предназначен для локальной базы.");
const db = new PrismaClient();
const base = initialShowPlan();
const tracks = {
  Poker: "gaga",
  Seine: "france",
  WeDoNotSleep: "georgia",
  Super: "spain",
  Oops: "britney",
  Selena: "selena",
  Diablo: "china",
  Rings: "ariana",
  Hosts: "hosts",
  Gaga: "gaga",
};
const names = {
  Gaga: "Lady Gaga · вступление",
  Notice: "Объявление",
  NoticeAlt: "Объявление · вариант 2",
  Flyvision: "Flyvision",
  Check40: "Проверка звука",
  GoldenQuiet: "Golden · фон",
  MiduQuiet: "Midu · вход и выход",
  PaparazziQuiet: "Paparazzi · подложка",
  Sting: "Отбивка",
  End: "Завершение голосования",
  Win: "Награждение",
  Paparazzi: "Paparazzi · финал",
};
const copied = [];
try {
  const csv = await readFile(
    path.join(source, "Материалы", "Медиа.csv"),
    "utf8",
  );
  const files = [];
  await mkdir(dest, { recursive: true, mode: 0o700 });
  for (const row of csv.split(/\r?\n/)) {
    const [file, size, , , checksum] = row.split(",");
    if (
      !/^(03_AUDIO|06_TRANSITIONS|07_VOTING|08_AWARDS|09_FINAL)\/[a-zA-Z0-9/]+\.wav$/.test(
        file,
      )
    )
      continue;
    const winner = file.includes("/Winners/");
    const key = winner
      ? path.basename(file, ".wav")
      : file.split("/")[1].replace(".wav", "");
    const performance = base.performances.find((p) => p.id === tracks[key]);
    const name =
      (winner ? "Награждение · " : "") +
      (names[key] || performance?.title || key) +
      ".wav";
    const original = path.join(source, file);
    const bytes = Number(size);
    const id = "fv27-" + checksum;
    const existing = await db.backstageMaterial.findUnique({ where: { id } });
    if (
      existing &&
      (await stat(path.join(dest, existing.storageKey)).catch(() => null))
        ?.size === bytes
    )
      continue;
    if (
      createHash("sha256")
        .update(await readFile(original))
        .digest("hex") !== checksum
    )
      throw Error("Не совпадает файл " + file);
    const storageKey = randomUUID(),
      target = path.join(dest, storageKey);
    await copyFile(original, target, constants.COPYFILE_EXCL);
    copied.push(target);
    await chmod(target, 0o600);
    files.push({
      performance,
      data: { id, name, bytes, storageKey, mediaType: "audio/wav" },
    });
  }
  await db.$transaction(
    async (tx) => {
      const current = await tx.siteSetting.findUnique({
        where: { key: SHOW_PLAN_KEY },
      });
      const plan = showPlanSchema.parse(current?.value ?? base);
      const previous = await tx.backstageAct.findMany();
      const links = new Map();
      const marker = "private:concert-audio:v4";
      const first = !(await tx.siteSetting.findUnique({
        where: { key: marker },
      }));
      for (const [i, p] of base.performances.entries()) {
        const { title, song } = splitTitle(p.title);
        const existing =
          previous.find((a) => a.showPerformanceId === p.id) ??
          previous.find(
            (a) =>
              !a.showPerformanceId &&
              (a.song.trim().toLowerCase() === song.toLowerCase() ||
                a.title.trim().toLowerCase() === title.toLowerCase()),
          );
        const inPlan = plan.performances.find((a) => a.id === p.id);
        if (first && !inPlan) {
          const prev = plan.performances.findIndex(
            (a) => a.id === base.performances[i - 1]?.id,
          );
          plan.performances.splice(prev + 1, 0, p);
        }
        if (
          first &&
          inPlan &&
          [
            "Bzikebi — Zabuzei",
            "LeXie — GANMA",
            "La Seine",
            "Supercreativa",
          ].includes(inPlan.title)
        ) {
          inPlan.title = p.title;
          inPlan.duration = p.duration;
        }
        if (existing) {
          links.set(p.id, existing.id);
          if (first && !existing.archived && !existing.deletedAt) {
            const legacy = ["zabuzei", "ganma"].includes(
              existing.song.toLowerCase(),
            );
            await tx.backstageAct.update({
              where: { id: existing.id },
              data: { showPerformanceId: p.id, ...(legacy ? { song } : {}) },
            });
          }
        } else if (first) {
          const act = await tx.backstageAct.create({
            data: {
              title,
              song,
              country: p.country,
              countryCode: p.flag,
              guest: p.guest,
              showPerformanceId: p.id,
              music: 100,
            },
          });
          links.set(p.id, act.id);
        }
      }
      await tx.backstageAct.upsert({
        where: { id: LIBRARY_ID },
        create: {
          id: LIBRARY_ID,
          title: "Общая музыка",
          song: "",
          country: "",
        },
        update: {},
      });
      for (const { performance, data } of files) {
        const actId = links.get(performance?.id) ?? LIBRARY_ID;
        await tx.backstageMaterial.upsert({
          where: { id: data.id },
          create: { actId, ...data },
          update: { storageKey: data.storageKey, bytes: data.bytes },
        });
      }
      if (first) {
        const value = showPlanSchema.parse({
          ...plan,
          revision: plan.revision + 1,
        });
        await tx.siteSetting.upsert({
          where: { key: SHOW_PLAN_KEY },
          create: { key: SHOW_PLAN_KEY, value },
          update: { value },
        });
        await tx.siteSetting.create({ data: { key: marker, value: true } });
      }
    },
    { timeout: 30000, isolationLevel: "Serializable" },
  );
  console.log("Скопировано аудиофайлов", files.length);
} catch (error) {
  await Promise.all(copied.map((file) => unlink(file).catch(() => {})));
  throw error;
} finally {
  await db.$disconnect();
}
