import { PrismaClient } from "@prisma/client";
import { mkdir, mkdtemp, writeFile, rm, stat, rename, realpath } from "node:fs/promises";
import { existsSync, createWriteStream } from "node:fs";
import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { pipeline } from "node:stream/promises";
import path from "node:path";
import { tmpdir } from "node:os";

const db=new PrismaClient();
const destination=process.env.BACKUP_DIR;
const secret=process.env.BACKUP_SECRET;
if(!destination||!secret||secret.length<32) {
  console.error("Укажите отдельный BACKUP_DIR и BACKUP_SECRET длиной не менее 32 символов.");
  process.exit(1);
}
const folder=path.resolve(destination);
const root=await realpath(process.cwd());
if(folder===root||folder.startsWith(root+path.sep))throw Error("BACKUP_DIR должен находиться отдельно от рабочего проекта.");
await mkdir(folder,{recursive:true,mode:0o700});
const staging=await mkdtemp(path.join(tmpdir(),"flyvision-backup-"));
const stamp=new Date().toISOString().replaceAll(":","-");
const final=path.join(folder,"flyvision-"+stamp+".tar.gz.enc");
const partial=final+".partial";
try {
  if(process.argv.includes("--if-due")){
    const last=await db.backup.findFirst({orderBy:{createdAt:"desc"}});
    if(last&&Date.now()-last.createdAt.getTime()<7*24*60*60*1000){console.log("Резервная копия актуальна.");process.exitCode=0;await db.$disconnect();await rm(staging,{recursive:true,force:true});process.exit(0);}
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
    if(existsSync(directory)){const actual=await realpath(directory);args.push("-C",path.dirname(actual),path.basename(actual));}
  }
  const tar=spawn("tar",args,{stdio:["ignore","pipe","inherit"]});
  const finished=new Promise((resolve,reject)=>{tar.on("error",reject);tar.on("close",code=>code===0?resolve():reject(Error("Ошибка упаковки файлов")));});
  const iv=randomBytes(12);
  const cipher=createCipheriv("aes-256-gcm",createHash("sha256").update(secret).digest(),iv);
  const output=createWriteStream(partial,{flags:"wx",mode:0o600});
  output.write(Buffer.concat([Buffer.from("FLYVISION1"),iv]));
  await Promise.all([finished,pipeline(tar.stdout,cipher,output,{end:false})]);
  await new Promise((resolve,reject)=>{output.on("error",reject);output.end(cipher.getAuthTag(),resolve);});
  await rename(partial,final);
  const info=await stat(final);
  await db.backup.create({data:{fileUrl:path.basename(final),sizeBytes:Math.min(info.size,2147483647)}});
  console.log("Резервная копия сохранена.");
}catch(error){await rm(partial,{force:true});console.error("Не удалось создать резервную копию:",error instanceof Error?error.message:"Ошибка");process.exitCode=1;}
finally{await db.$disconnect();await rm(staging,{recursive:true,force:true});}
