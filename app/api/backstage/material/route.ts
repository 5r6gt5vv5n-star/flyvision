import { sameOrigin } from "@/lib/request-security";
import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { materialAccess, materialsDir, materialPath } from "@/lib/private-material";
import { prisma } from "@/lib/prisma";

const MAX=40*1024*1024;
const types=new Set(["image/jpeg","image/png","image/webp","audio/mpeg","audio/wav","audio/mp4","audio/x-wav","video/mp4","video/quicktime","application/pdf","application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/vnd.openxmlformats-officedocument.presentationml.presentation"]);
const response=(body:object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(request:NextRequest){
  const access=await materialAccess();
  if(!access)return response({error:"Доступ закрыт"},401);
  if(!sameOrigin(request))return response({error:"Недопустимый запрос"},403);
  const length=Number(request.headers.get("content-length")||0);
  if(length>MAX+65536)return response({error:"Максимальный размер — 40 МБ"},413);
  const form=await request.formData().catch(()=>null);
  const actId=form?.get("actId");
  const file=form?.get("file");
  if(typeof actId!=="string"||actId.length>100||!(file instanceof File)||!file.size||file.size>MAX||!types.has(file.type))return response({error:"Выберите поддерживаемый файл до 40 МБ"},400);
  const key=randomUUID();
  const destination=materialPath(key);
  try{
    await mkdir(materialsDir(),{recursive:true,mode:0o700});
    await writeFile(destination,Buffer.from(await file.arrayBuffer()),{flag:"wx",mode:0o600});
    await prisma.$transaction(async tx=>{
      await tx.$queryRaw`SELECT id FROM "BackstageAct" WHERE id=${actId} FOR UPDATE`;
      const act=await tx.backstageAct.findFirst({where:{id:actId,archived:false}});
      if(!act)throw Error("archived");
      if(access.member){
        const member=await tx.backstageSlot.findUnique({where:{number:access.member.number}});
        if(!member?.enabled||member.version!==access.member.version)throw Error("access");
      }
      await tx.backstageMaterial.create({data:{actId,name:file.name.replace(/[\u0000-\u001f]/g,"").slice(0,200)||"Материал",mediaType:file.type,bytes:file.size,storageKey:key}});
    });
    return response({ok:true});
  }catch{await unlink(destination).catch(()=>{});return response({error:"Не удалось сохранить файл. Проверьте доступ и состояние номера."},409);}
}
