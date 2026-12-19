import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import argon2 from "argon2";
import { PrismaClient } from "@prisma/client";

const envPath = resolve(process.cwd(), ".env");
try {
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || match[2].startsWith("#") || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
  }
} catch {}

if (!process.env.DATABASE_URL || !/^postgres(?:ql)?:\/\//i.test(process.env.DATABASE_URL) || /USER:PASSWORD|HOST:|\/DATABASE(?:\?|$)/i.test(process.env.DATABASE_URL)) {
  console.error("DATABASE_URL отсутствует. Добавьте адрес PostgreSQL в локальный .env.");
  process.exit(1);
}
if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32 || process.env.SESSION_SECRET.startsWith("replace-with-")) {
  console.error("Добавьте в .env SESSION_SECRET длиной не менее 32 символов.");
  process.exit(1);
}

const rl = readline.createInterface({ input: stdin, output: stdout });
const email = (await rl.question("Почта администратора: ")).trim().toLowerCase();
rl.close();

function readHidden(prompt) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
    const promptRl = readline.createInterface({ input: stdin, output: stdout });
    return promptRl.question(prompt).finally(() => promptRl.close());
  }
  return new Promise((resolvePromise, reject) => {
    stdout.write(prompt);
    let value = "";
    stdin.setRawMode(true);
    stdin.resume();
    const cleanup = () => {
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdout.write("\n");
    };
    const onData = (chunk) => {
      for (const char of String(chunk)) {
        if (char === "\u0003") {
          cleanup();
          reject(new Error("Создание администратора отменено."));
          return;
        }
        if (char === "\r" || char === "\n") {
          cleanup();
          resolvePromise(value);
          return;
        }
        if (char === "\u007f" || char === "\b") value = value.slice(0, -1);
        else if (char >= " ") value += char;
      }
    };
    stdin.on("data", onData);
  });
}

if (!/^\S+@\S+\.\S+$/.test(email)) {
  console.error("Укажите корректный адрес электронной почты.");
  process.exit(1);
}
const password = await readHidden("Пароль (не менее 12 символов, ввод скрыт): ");
const confirmation = await readHidden("Повторите пароль: ");
if (password.length < 12 || password.length > 200) {
  console.error("Пароль должен содержать от 12 до 200 символов.");
  process.exit(1);
}
if (password !== confirmation) {
  console.error("Пароли не совпадают.");
  process.exit(1);
}

const prisma = new PrismaClient();
try {
  if (await prisma.adminUser.count()) {
    console.error("Администратор уже создан. Новый открытый аккаунт не добавлен.");
    process.exitCode = 1;
  } else {
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    await prisma.adminUser.create({ data: { email, passwordHash, role: "ADMIN" } });
    console.log(`Администратор ${email} создан. Теперь войдите на странице /admin/login.`);
  }
} catch (error) {
  console.error("Не удалось создать администратора. Проверьте DATABASE_URL и выполните npm run db:push.");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
