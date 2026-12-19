import { sameOrigin } from '@/lib/request-security';
import { NextRequest,NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { mkdir,writeFile,unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { authorizeObjectUpload,beginObjectUpload,cloudStorageKey,completeObjectUpload,deleteCloudFile,objectStorageReady,putCloudFile,removePendingUpload,uploadInput } from '@/lib/object-storage';

const limit=12*1024*1024;
const types=new Set(['image/jpeg','image/png','image/webp']);
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
function validImage(type:string,bytes:Uint8Array){
  const buffer=Buffer.from(bytes);
  return type==='image/jpeg'?buffer[0]===255&&buffer[1]===216:type==='image/png'?buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):buffer.toString('ascii',0,4)==='RIFF'&&buffer.toString('ascii',8,12)==='WEBP';
}
const result=(id:string)=>reply({ok:true,url:'/api/media/'+id});
export async function POST(request:NextRequest){
  const session=await getAdminSession();
  if(!session||!await prisma.adminUser.findFirst({where:{id:session.id,role:'ADMIN'}}))return reply({error:'Доступ закрыт'},401);
  if(!sameOrigin(request))return reply({error:'Недопустимый запрос'},403);
  const owner='admin:'+session.id;
  if(request.headers.get('content-type')?.includes('application/json')){
    const body=await request.json().catch(()=>null);
    if(body?.mode==='prepare'){
      const input=uploadInput(body);
      if(!input.success||!types.has(input.data.mimeType)||input.data.bytes>limit)return reply({error:'Выберите JPG, PNG или WebP до 12 МБ'},400);
      if(!objectStorageReady())return reply({local:true});
      try{return reply(await beginObjectUpload({...input.data,kind:'media',owner}));}catch{return reply({error:'Не удалось подготовить загрузку'},500);}
    }
    if(body?.mode==='complete'){
      const info=await authorizeObjectUpload(body.token,owner,'media');
      if(!info||!types.has(info.mimeType)||info.bytes>limit)return reply({error:'Загрузка недействительна'},400);
      const key=cloudStorageKey(info.id);
      try{
        const existing=await prisma.mediaAsset.findUnique({where:{storageKey:key},select:{id:true}});
        if(existing)return result(existing.id);
        await completeObjectUpload(info,bytes=>validImage(info.mimeType,bytes));
        const asset=await prisma.mediaAsset.upsert({where:{storageKey:key},create:{name:info.name,mimeType:info.mimeType,bytes:info.bytes,storageKey:key},update:{}});
        await removePendingUpload(info).catch(()=>{});
        return result(asset.id);
      }catch{const saved=await prisma.mediaAsset.findUnique({where:{storageKey:key},select:{id:true}}).catch(()=>null);return saved?result(saved.id):reply({error:'Не удалось подтвердить загрузку'},409);}
    }
    return reply({error:'Недопустимый запрос'},400);
  }
  if(Number(request.headers.get('content-length')||0)>limit+65536)return reply({error:'Файл больше 12 МБ'},413);
  const form=await request.formData().catch(()=>null),file=form?.get('file');
  if(!(file instanceof File)||!types.has(file.type)||file.size>limit||!file.size)return reply({error:'Выберите JPG, PNG или WebP до 12 МБ'},400);
  const bytes=new Uint8Array(await file.arrayBuffer());
  if(!validImage(file.type,bytes))return reply({error:'Формат файла не соответствует содержимому'},400);
  const id=randomUUID(),dir=process.env.PUBLIC_MEDIA_DIR||path.join(process.cwd(),'.flyvision-media'),destination=path.join(dir,id);
  let storageKey:string=id;
  try{
    if(objectStorageReady())storageKey=await putCloudFile('media',id,bytes,file.type);
    else{await mkdir(dir,{recursive:true,mode:0o700});await writeFile(destination,bytes,{flag:'wx',mode:0o600});}
    const asset=await prisma.mediaAsset.create({data:{name:file.name.slice(0,200),mimeType:file.type,bytes:file.size,storageKey}});return result(asset.id);
  }catch{if(storageKey.startsWith('s3:'))await deleteCloudFile('media',storageKey).catch(()=>{});else await unlink(destination).catch(()=>{});return reply({error:'Не удалось сохранить файл'},500);}
}
