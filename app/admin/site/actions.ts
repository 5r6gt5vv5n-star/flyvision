"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { visualFieldById, visualStorageKey, getVisualEditorFields } from "@/lib/visual-content-server";
import {updateVisualRecord} from "@/lib/visual-records";
import {layoutPrefix,isPublicLayoutPage,parseLayout} from "@/lib/visual-layout";
import { localImagePath } from "@/lib/site-content";

type Change={id:string;value:string|null;expected:string|null};

export async function publishVisualChanges(changes:Change[]){
  const admin=await requireAdmin();
  if(!Array.isArray(changes)||changes.length>2000||new Set(changes.map(change=>change.id)).size!==changes.length)return {ok:false as const,error:"Проверьте список изменений."};
  const baseId=(id:string)=>id.endsWith(":en")?id.slice(0,-3):id;
  const dynamicFields=changes.some(change=>!change.id.startsWith(layoutPrefix)&&!visualFieldById.has(baseId(change.id)))?new Map((await getVisualEditorFields()).fields.map(field=>[field.id,field])):visualFieldById;
  for(const {id,value} of changes){
    if(id.startsWith(layoutPrefix)){
      if(!isPublicLayoutPage(id.slice(layoutPrefix.length))||value!==null&&(typeof value!=="string"||value.length>120000||parseLayout(value)===null))return {ok:false as const,error:"Проверьте оформление страницы."};
      continue;
    }
    const field=dynamicFields.get(baseId(id));
    if(!field||(id.endsWith(":en")&&(field.kind!=="text"||field.record&&!field.record.localized))||value!==null&&typeof value!=="string")return {ok:false as const,error:"Поле не найдено."};
    if(value===null){if(field.record)return {ok:false as const,error:"Введите значение поля."};continue;}
    if(field.record?.required&&!value.trim())return {ok:false as const,error:`Заполните поле: ${field.label}.`};
    if(value.length>12000||field.kind==="color"&&!/^#[0-9a-f]{6}$/i.test(value)||["image","background"].includes(field.kind)&&value!==""&&!localImagePath(value,""))return {ok:false as const,error:`Проверьте значение: ${field.label}.`};
  }
  try{
    await prisma.$transaction(async tx=>{
      for(const {id,value,expected} of changes){
        const field=dynamicFields.get(baseId(id));
        if(value?.startsWith("/api/media/")&&field&&["image","background"].includes(field.kind)){
          const asset=await tx.mediaAsset.findUnique({where:{id:value.slice("/api/media/".length)},select:{id:true}});
          if(!asset)throw Error("image");
        }
        if(field?.record)await updateVisualRecord(tx,field.record,field.kind,id,value,expected);
        else{
          const key=visualStorageKey(id);
          const current=await tx.siteSetting.findUnique({where:{key}});
          if((typeof current?.value==="string"?current.value:null)!==expected)throw Error("conflict");
          if(value===null)await tx.siteSetting.deleteMany({where:{key}});
          else await tx.siteSetting.upsert({where:{key},create:{key,value},update:{value}});
        }
        await tx.adminAuditLog.create({data:{actorEmail:admin.email,action:"visual-content",entity:"site",entityId:id,details:{previous:expected,current:value}}});
      }
    },{isolationLevel:"Serializable",timeout:30000});
    revalidatePath("/","layout");
    return {ok:true as const};
  }catch(error){return {ok:false as const,error:error instanceof Error&&error.message==="conflict"?"Поле изменено в другом окне. Обновите редактор.":"Не удалось опубликовать изменения."};}
}
