import { PrismaClient } from "@prisma/client";
import { mkdir, mkdtemp, writeFile, rm, stat, rename, realpath } from "node:fs/promises";
import { existsSync, createWriteStream } from "node:fs";
import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { pipeline } from "node:stream/promises";
import path from "node:path";
import { tmpdir } from "node:os";

const db=new PrismaClient();
const destination=process.env.BACKUP_DIR;
const secret=process.env.BACKUP_SECRET;
if(process.env.VERCEL==="1"||!destination||!secret||secret.trim().length<32||secret===process.env.SESSION_SECRET) {
  console.error("Нужны постоянное хранилище вне Vercel и отдельный BACKUP_SECRET длиной не менее 32 символов.");
  process.exit(1);
}
const requested=path.resolve(destination);
const root=await realpath(process.cwd());
const inProject = dir => dir===root || dir.startsWith(root+path.sep);
if(inProject(requested))throw Error("BACKUP_DIR должен находиться отдельно от рабочего проекта.");
await mkdir(requested,{recursive:true,mode:0o700});
const folder=await realpath(requested);
if(inProject(folder))throw Error("Путь к архиву ведёт в рабочий проект.");
const staging=await mkdtemp(path.join(tmpdir(),"flyvision-backup-"));
const stamp=new Date().toISOString().replaceAll(":","-");
const final=path.join(folder,"flyvision-"+stamp+".tar.gz.enc");
const partial=final+".partial";
try {
  if(process.argv.includes("--if-due")){
    const last=await db.backup.findFirst({orderBy:{createdAt:"desc"}});
    if(last && Date.now()-last.createdAt.getTime()<7*24*60*60*1000 &&
       /^flyvision-[0-9TZ.-]+\.tar\.gz\.enc$/.test(last.fileUrl)) {
      const current = path.join(folder,last.fileUrl);
      const info = await stat(current).catch(()=>null);
      if (info?.isFile() && Math.min(info.size,2147483647)===last.sizeBytes) {
        console.log("Резервная копия актуальна.");
        await db.$disconnect();await rm(staging,{recursive:true,force:true});process.exit(0);
      }
    }
  }
  const database=await db.$transaction(async tx=>{
    const names=await tx.$queryRaw`SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`;
    const tables={};
    for(const {tablename} of names){
      if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(tablename))throw Error("Некорректное имя таблицы.");
      const [{rows}]=await tx.$queryRawUnsafe('SELECT COALESCE(jsonb_agg(to_jsonb(t)),\'[]\'::jsonb) AS rows FROM "'+tablename+'" t');
      tables[tablename]=rows;
    }
    return {format:"flyvision-logical-v1",createdAt:new Date().toISOString(),tables};
  },{isolationLevel:"RepeatableRead",timeout:120000});
  await writeFile(path.join(staging,"database.json"),JSON.stringify(database),{mode:0o600});
  const schema=await import("node:fs/promises").then(fs=>fs.readFile(path.join(root,"prisma/schema.prisma")));
  await writeFile(path.join(staging,"schema.prisma"),schema,{mode:0o600});
  const args=["-czf","-","-C",staging,"database.json","schema.prisma"];
  for(const directory of [path.join(root,"public"),process.env.PRIVATE_MEDIA_DIR||path.join(root,".flyvision-private"),process.env.PUBLIC_MEDIA_DIR||path.join(root,".flyvision-media")]){
    if (existsSync(directory)) {
      const actual=await realpath(directory);
      if (folder === actual || folder.startsWith(actual+path.sep)) throw Error("Архив не должен попадать в копируемую папку.");
      args.push("-C",path.dirname(actual),path.basename(actual));
    }
  }
  const tar=spawn("tar",args,{stdio:["ignore","pipe","inherit"]});
  const finished=new Promise((resolve,reject)=>{tar.on("error",reject);tar.on("close",code=>code===0?resolve():reject(Error("Ошибка упаковки файлов")));});
  const iv=randomBytes(12);
  const cipher=createCipheriv("aes-256-gcm",createHash("sha256").update(secret).digest(),iv);
  const output=createWriteStream(partial,{flags:"wx",mode:0o600});
  output.write(Buffer.concat([Buffer.from("FLYVISION1"),iv]));
  await Promise.all([finished,pipeline(tar.stdout,cipher,output,{end:false})]);
  await new Promise((resolve,reject)=>{output.on("error",reject);output.end(cipher.getAuthTag(),resolve);});
  // Only publish and register a complete, authenticated archive with a valid snapshot.
  const verifier = fileURLToPath(new URL("./verify-backup.mjs", import.meta.url));
  await promisify(execFile)(process.execPath, [verifier, partial], {
    env: { PATH: process.env.PATH, BACKUP_SECRET: secret }, timeout: 300000,
  });
  await rename(partial,final);
  const info=await stat(final);
  await db.backup.create({data:{fileUrl:path.basename(final),sizeBytes:Math.min(info.size,2147483647)}});
  console.log("Резервная копия сохранена.");
}catch(error){await rm(partial,{force:true});console.error("Не удалось создать или проверить резервную копию.");process.exitCode=1;}
finally{await db.$disconnect();await rm(staging,{recursive:true,force:true});}
