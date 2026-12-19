import { sameOrigin } from "@/lib/request-security";
import { NextRequest,NextResponse } from "next/server";
import {getAdminSession} from "@/lib/admin-auth";
import {prisma} from "@/lib/prisma";
import {mkdir,writeFile,unlink} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import path from "node:path";
const limit=12*1024*1024;
const types=new Set(["image/jpeg","image/png","image/webp"]);
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request:NextRequest){
 const session=await getAdminSession();
 if(!session||!await prisma.adminUser.findFirst({where:{id:session.id,role:"ADMIN"}}))return reply({error:"Доступ закрыт"},401);
 if(!sameOrigin(request))return reply({error:"Недопустимый запрос"},403);
 if(Number(request.headers.get("content-length")||0)>limit+65536)return reply({error:"Файл больше 12 МБ"},413);
 const form=await request.formData().catch(()=>null),file=form?.get("file");
 if(!(file instanceof File)||!types.has(file.type)||file.size>limit||!file.size)return reply({error:"Выберите JPG, PNG или WebP до 12 МБ"},400);
 const buffer=Buffer.from(await file.arrayBuffer());
 const valid=file.type==="image/jpeg"?buffer[0]===255&&buffer[1]===216:file.type==="image/png"?buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):buffer.toString("ascii",0,4)==="RIFF"&&buffer.toString("ascii",8,12)==="WEBP";
 if(!valid)return reply({error:"Формат файла не соответствует содержимому"},400);
 const key=randomUUID();
 const dir=process.env.PUBLIC_MEDIA_DIR||path.join(process.cwd(),".flyvision-media");
 const destination=path.join(dir,key);
 try{await mkdir(dir,{recursive:true,mode:0o700});await writeFile(destination,buffer,{flag:"wx",mode:0o600});const asset=await prisma.mediaAsset.create({data:{name:file.name.slice(0,200),mimeType:file.type,bytes:file.size,storageKey:key}});return reply({ok:true,url:"/api/media/"+asset.id});}catch{await unlink(destination).catch(()=>{});return reply({error:"Не удалось сохранить файл"},500);}
}
