import { sameOrigin } from "@/lib/request-security";
import { NextRequest, NextResponse } from "next/server";
import { readFile,unlink } from "node:fs/promises";
import { materialAccess,materialPath } from "@/lib/private-material";
import {canAccessAct} from "@/lib/rooms";
import { prisma } from "@/lib/prisma";
import {deleteCloudFile,getCloudFile,isCloudStorageKey} from "@/lib/object-storage";

const response=(body:object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(_request:NextRequest,{params}:{params:Promise<{id:string}>}){
  const access=await materialAccess();
  if(!access)return response({error:"Доступ закрыт"},401);
  const {id}=await params;
  const material=await prisma.backstageMaterial.findUnique({where:{id}});
  if(!material||access.member&&!await canAccessAct(material.actId,access.member.number))return response({error:"Файл не найден"},404);
  try{
    const bytes=isCloudStorageKey(material.storageKey)?await getCloudFile("material",material.storageKey):new Uint8Array(await readFile(materialPath(material.storageKey)));
    return new NextResponse(bytes,{headers:{"Content-Type":"application/octet-stream","Content-Disposition":"attachment; filename*=UTF-8''"+encodeURIComponent(material.name),"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Content-Length":String(material.bytes)}});
  }catch{return response({error:"Файл не найден"},404);}
}
export async function DELETE(request:NextRequest,{params}:{params:Promise<{id:string}>}){
  const access=await materialAccess();
  if(!access)return response({error:"Доступ закрыт"},401);
  if(!sameOrigin(request))return response({error:"Недопустимый запрос"},403);
  const {id}=await params;
  try{
    const material=await prisma.$transaction(async tx=>{
      const item=await tx.backstageMaterial.findUnique({where:{id}});
      if(!item||access.member&&!await canAccessAct(item.actId,access.member.number,tx))throw Error();
      await tx.$queryRaw`SELECT id FROM "BackstageAct" WHERE id=${item.actId} FOR UPDATE`;
      if(!await tx.backstageAct.findFirst({where:{id:item.actId,archived:false,deletedAt:null}}))throw Error();
      return tx.backstageMaterial.delete({where:{id}});
    });
    if(isCloudStorageKey(material.storageKey))await deleteCloudFile("material",material.storageKey).catch(()=>{});
    else await unlink(materialPath(material.storageKey)).catch(()=>{});
    return response({ok:true});
  }catch{return response({error:"Файл не найден или номер в архиве"},409);}
}
