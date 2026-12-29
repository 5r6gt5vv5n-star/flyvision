import { allowed, matches } from "@/lib/upload-policy";
import { throttle } from "@/lib/access-control";
import { LIBRARY_ID } from "@/lib/show-plan";
import { sameOrigin } from '@/lib/request-security';
import { NextRequest,NextResponse } from 'next/server';
import { mkdir,writeFile,unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { materialAccess,materialsDir,materialPath } from '@/lib/private-material';
import {canAccessAct} from "@/lib/rooms";
import { prisma } from '@/lib/prisma';
import { authorizeObjectUpload,beginObjectUpload,cloudStorageKey,completeObjectUpload,deleteCloudFile,objectStorageReady,putCloudFile,removePendingUpload,uploadInput } from '@/lib/object-storage';

const MAX=100*1024*1024;
const response=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
const cleanName=(name:string)=>name.replace(/[\u0000-\u001f]/g,'').slice(0,200)||'Материал';
type Access=NonNullable<Awaited<ReturnType<typeof materialAccess>>>;
async function saveMaterial(access:Access,fields:{actId:string;name:string;mediaType:string;bytes:number;storageKey:string}){
  await prisma.$transaction(async tx=>{
    await tx.$queryRaw`SELECT id FROM "BackstageAct" WHERE id=${fields.actId} FOR UPDATE`;
    if(!await tx.backstageAct.findFirst({where:{id:fields.actId,archived:false,deletedAt:null}}))throw Error('archived');
    if(access.member){if(fields.actId===LIBRARY_ID||!await canAccessAct(fields.actId,access.member.number,tx))throw Error("access");const member=await tx.backstageSlot.findUnique({where:{number:access.member.number}});if(!member?.enabled||member.version!==access.member.version)throw Error('access');}
    await tx.backstageMaterial.upsert({where:{storageKey:fields.storageKey},create:fields,update:{}});
  });
}
export async function POST(request:NextRequest){
  const access=await materialAccess();
  if(!access)return response({error:'Доступ закрыт'},401);
  if(!sameOrigin(request))return response({error:'Недопустимый запрос'},403);
  const owner=access.member?`member:${access.member.number}:${access.member.version}`:'admin';
  const limited = await throttle("upload", owner);
  if (limited) return limited;
  if(request.headers.get('content-type')?.includes('application/json')){
    const body=await request.json().catch(()=>null);
    if(body?.mode==='prepare'){
      const input=uploadInput(body);
      if(!input.success||!input.data.actId||!allowed(input.data,"material"))return response({error:'Фото до 5 МБ, остальные поддерживаемые файлы до 100 МБ'},400);
      if(!await prisma.backstageAct.findFirst({where:{id:input.data.actId,archived:false,deletedAt:null},select:{id:true}}))return response({error:'Номер не найден или в архиве'},409);
      if(access.member&&(input.data.actId===LIBRARY_ID||!await canAccessAct(input.data.actId,access.member.number)))return response({error:"Доступ к комнате закрыт"},403);
      if(!objectStorageReady())return response({local:true});
      try{return response(await beginObjectUpload({...input.data,name:cleanName(input.data.name),kind:'material',owner}));}catch{return response({error:'Не удалось подготовить загрузку'},500);}
    }
    if(body?.mode==='complete'){
      const info=await authorizeObjectUpload(body.token,owner,'material');
      if(!info||!info.actId||!allowed(info,"material"))return response({error:'Загрузка недействительна'},400);
      if(access.member&&!await canAccessAct(info.actId,access.member.number))return response({error:"Доступ к комнате закрыт"},403);
      const storageKey=cloudStorageKey(info.id);
      try{
        const existing=await prisma.backstageMaterial.findUnique({where:{storageKey},select:{id:true}});
        if(existing)return response({ok:true});
        await completeObjectUpload(info);
        await saveMaterial(access,{actId:info.actId,name:cleanName(info.name),mediaType:info.mimeType,bytes:info.bytes,storageKey});
        await removePendingUpload(info).catch(()=>{});
        return response({ok:true});
      }catch{const saved=await prisma.backstageMaterial.findUnique({where:{storageKey},select:{id:true}}).catch(()=>null);return saved?response({ok:true}):response({error:'Не удалось сохранить файл. Проверьте доступ и состояние номера.'},409);}
    }
    return response({error:'Недопустимый запрос'},400);
  }
  const length=Number(request.headers.get('content-length')||0);
  if(length>MAX+65536)return response({error:'Максимальный размер — 100 МБ'},413);
  const form=await request.formData().catch(()=>null),actId=form?.get('actId'),file=form?.get('file');
  if(typeof actId!=='string'||actId.length>100||!(file instanceof File)||!file.size||file.size>MAX||!allowed({name:file.name,mimeType:file.type,bytes:file.size},"material"))return response({error:'Фото до 5 МБ, остальные поддерживаемые файлы до 100 МБ'},400);
  if(access.member&&!await canAccessAct(actId,access.member.number))return response({error:"Доступ к комнате закрыт"},403);
  const id=randomUUID(),destination=materialPath(id),bytes=new Uint8Array(await file.arrayBuffer());
  if(!matches(file.type,file.size,bytes))return response({error:'Формат файла не соответствует содержимому'},400);
  let storageKey:string=id;
  try{
    if(objectStorageReady())storageKey=await putCloudFile('material',id,bytes,file.type);
    else{await mkdir(materialsDir(),{recursive:true,mode:0o700});await writeFile(destination,bytes,{flag:'wx',mode:0o600});}
    await saveMaterial(access,{actId,name:cleanName(file.name),mediaType:file.type,bytes:file.size,storageKey});
    return response({ok:true});
  }catch{if(storageKey.startsWith('s3:'))await deleteCloudFile('material',storageKey).catch(()=>{});else await unlink(destination).catch(()=>{});return response({error:'Не удалось сохранить файл. Проверьте доступ и состояние номера.'},409);}
}
