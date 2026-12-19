import {createDecipheriv,createHash} from "node:crypto";
import {createReadStream,createWriteStream} from "node:fs";
import {open,mkdtemp,rm,readFile,stat} from "node:fs/promises";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {pipeline} from "node:stream/promises";
import path from "node:path";
import {tmpdir} from "node:os";
const run=promisify(execFile);
const filename=process.argv[2];
const secret=process.env.BACKUP_SECRET;
if(!filename||!secret||secret.length<32)throw Error("Укажите файл и BACKUP_SECRET.");
const file=await open(filename,"r");
const info=await file.stat();
const header=Buffer.alloc(22),tag=Buffer.alloc(16);
await file.read(header,0,22,0);await file.read(tag,0,16,info.size-16);await file.close();
if(header.subarray(0,10).toString()!=="FLYVISION1"||info.size<=38)throw Error("Неизвестный формат резервной копии.");
const staging=await mkdtemp(path.join(tmpdir(),"flyvision-restore-check-"));
try {
 const archive=path.join(staging,"archive.tar.gz");
 const decipher=createDecipheriv("aes-256-gcm",createHash("sha256").update(secret).digest(),header.subarray(10));decipher.setAuthTag(tag);
 await pipeline(createReadStream(filename,{start:22,end:info.size-17}),decipher,createWriteStream(archive,{mode:0o600}));
 const {stdout}=await run("tar",["-tzf",archive],{maxBuffer:10*1024*1024});
 if(!stdout.split("\n").includes("database.json")||!stdout.split("\n").includes("schema.prisma"))throw Error("Не хватает обязательных файлов.");
 await run("tar",["-xzf",archive,"-C",staging,"database.json","schema.prisma"]);
 const data=JSON.parse(await readFile(path.join(staging,"database.json"),"utf8"));
 if(data.format!=="flyvision-logical-v1"||typeof data.tables!=="object"||!Array.isArray(data.tables.Event)||!Array.isArray(data.tables.AdminUser))throw Error("Некорректная структура данных.");
 console.log(`Проверены шифрование, архив и данные ${Object.keys(data.tables).length} таблиц.`);
}finally{await rm(staging,{recursive:true,force:true});}
