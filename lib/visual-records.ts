import "server-only";
import {Prisma} from "@prisma/client";
import {prisma} from "@/lib/prisma";
import {publishedNewsWhere, localized} from "@/lib/site-content";
import {guestKey,isKnownGuest} from "./vote-results";
import {recordVisualId,type VisualContent,type VisualField,type VisualRecord} from "./visual-content";

function recordValue(value:unknown,language?:"ru"|"en"):string|null{
  if(language&&value&&typeof value==="object"&&!Array.isArray(value)){
    const translated=(value as Record<string,unknown>)[language];
    return typeof translated==="string"?translated:null;
  }
  if(language==="en")return null;
  return typeof value==="string"?value:null;
}

export async function getVisualRecords():Promise<{fields:VisualField[];values:VisualContent}>{
  if(!process.env.DATABASE_URL)return {fields:[],values:{}};
  const fields:VisualField[]=[],values:VisualContent={};
  function add(record:VisualRecord,kind:VisualField["kind"],page:string,label:string,value:unknown,relatedPages?:string[]){
    const id=recordVisualId(record.model,record.id,record.property);
    const ru=recordValue(value,record.localized?"ru":undefined),en=record.localized?recordValue(value,"en"):null;
    if(ru!==null)values[id]=ru;
    if(en!==null)values[id+":en"]=en;
    fields.push({id,kind,page,pages:relatedPages,label,initial:ru??en??"",english:en??ru??undefined,record});
  }
  const [events,news,people,videos,winners,photos]=await Promise.all([
    prisma.event.findMany({where:{published:true,deletedAt:null}}),
    prisma.news.findMany({where:publishedNewsWhere(),include:{event:{select:{slug:true}}}}),
    prisma.participant.findMany({where:{visible:true,deletedAt:null,event:{published:true,deletedAt:null}},include:{event:{select:{slug:true}}}}),
    prisma.video.findMany({where:{published:true,deletedAt:null,OR:[{eventId:null},{event:{published:true,deletedAt:null}}]}}),
    prisma.winner.findMany({where:{event:{published:true,deletedAt:null}},include:{event:{select:{slug:true}}}}),
    prisma.photo.findMany({where:{album:{published:true,deletedAt:null,OR:[{eventId:null},{event:{published:true,deletedAt:null}}]}},include:{album:{select:{titleI18n:true}}}}),
  ]).catch(()=>[[],[],[],[],[],[]] as const);
  for(const event of events){
    const page="/editions/"+encodeURIComponent(event.slug);
    const base={model:"event" as const,id:event.id};
    add({...base,property:"titleI18n",localized:true,required:true},"text",page,"Заголовок выпуска",event.titleI18n);
    add({...base,property:"descriptionI18n",localized:true},"text",page,"Описание выпуска",event.descriptionI18n);
    add({...base,property:event.conceptCity?"conceptCity":"city",required:true},"text",page,event.conceptCity?"Город айдентики":"Город проведения",event.conceptCity||event.city);
    add({...base,property:"venue"},"text",page,"Площадка",event.venue,event.slug==="china-2027"?["/venue"]:undefined);
    add({...base,property:"heroUrl"},"background",page,"Фотография выпуска",event.heroUrl);
    add({...base,property:"logoUrl"},"image",page,"Логотип выпуска",event.logoUrl);
    add({...base,property:"accent"},"color",page,"Цвет оформления выпуска",event.accent);
  }
  for(const item of news){
    const page="/news/"+encodeURIComponent(item.slug),related=item.event?.slug==="china-2027"?["/china-2027/news/"+encodeURIComponent(item.slug)]:undefined;
    const base={model:"news" as const,id:item.id};
    add({...base,property:"titleI18n",localized:true,required:true},"text",page,"Заголовок новости",item.titleI18n,related);
    add({...base,property:"excerptI18n",localized:true},"text",page,"Краткое описание",item.excerptI18n,related);
    add({...base,property:"bodyI18n",localized:true},"text",page,"Текст новости",item.bodyI18n,related);
    add({...base,property:"category"},"text",page,"Категория",item.category,related);
    add({...base,property:"coverUrl"},"image",page,`Обложка · ${localized(item.titleI18n)}`,item.coverUrl,["/","/news",...(related??[]),...(item.event?.slug==="china-2027"?["/china-2027/news"]:[])]);
  }
  const guestSettings=await prisma.siteSetting.findMany({where:{key:{in:people.map(p=>guestKey(p.id))}}}).catch(()=>[]);
  const guests=new Set(guestSettings.filter(s=>s.value===true).map(s=>s.key));
  for(const person of people){
    const page="/editions/"+encodeURIComponent(person.event.slug)+"/participants/"+encodeURIComponent(person.id);
    const base={model:"participant" as const,id:person.id};
    const guest=guests.has(guestKey(person.id))||isKnownGuest(person.name,person.event.slug);
    const rosterPage=person.event.slug==="china-2027"?[guest?"/china-2027/guests":"/china-2027/participants"]:[];
    add({...base,property:"name",required:true},"text",page,`${guest?"Имя гостя":"Имя участника"} · ${person.name}`,person.name,rosterPage);
    add({...base,property:"song",required:true},"text",page,`Песня · ${person.name}`,person.song,rosterPage);
    add({...base,property:"bioI18n",localized:true},"text",page,"Биография",person.bioI18n);
    add({...base,property:"photoUrl"},"image",page,`Фото · ${person.name}`,person.photoUrl,guest?rosterPage:["/","/participants","/vote",`/editions/${person.event.slug}`,...rosterPage]);
  }
  for(const video of videos)add({model:"video",id:video.id,property:"posterUrl"},"image","/media",`Обложка видео · ${localized(video.titleI18n)||"Видео"}`,video.posterUrl);
  for(const winner of winners)add({model:"winner",id:winner.id,property:"photoUrl"},"image",`/editions/${winner.event.slug}`,`Фото победителя · ${winner.name}`,winner.photoUrl,[`/${winner.event.slug}`]);
  for(const photo of photos)add({model:"photo",id:photo.id,property:"url",required:true},"image","/media",`Фотоальбом · ${localized(photo.album.titleI18n)}`,photo.url);
  return {fields,values};
}

export async function updateVisualRecord(tx:Prisma.TransactionClient,record:VisualRecord,kind:VisualField["kind"],id:string,value:string|null,expected:string|null){
  if(value===null||record.required&&!value.trim())throw Error("record-value");
  const language=record.localized?(id.endsWith(":en")?"en":"ru"):undefined;
  const where={id:record.id};
  const row=record.model==="event"?await tx.event.findUnique({where}):record.model==="news"?await tx.news.findUnique({where}):record.model==="video"?await tx.video.findUnique({where}):record.model==="winner"?await tx.winner.findUnique({where}):record.model==="photo"?await tx.photo.findUnique({where}):await tx.participant.findUnique({where});
  if(!row||("deletedAt" in row&&row.deletedAt))throw Error("record-value");
  const old=(row as unknown as Record<string,unknown>)[record.property];
  if(recordValue(old,language)!==expected)throw Error("conflict");
  let next:Prisma.InputJsonValue|null=value;
  if(language){
    const previous=old&&typeof old==="object"&&!Array.isArray(old)?old as Prisma.InputJsonObject:typeof old==="string"?{ru:old}:{};
    next={...previous,[language]:value};
  }else if((kind==="image"||kind==="background")&&!value)next=null;
  const data={[record.property]:next};
  if(record.model==="event")await tx.event.update({where:{id:record.id},data:data as Prisma.EventUpdateInput});
  else if(record.model==="news")await tx.news.update({where:{id:record.id},data:data as Prisma.NewsUpdateInput});
  else if(record.model==="video")await tx.video.update({where,data:data as Prisma.VideoUpdateInput});
  else if(record.model==="winner")await tx.winner.update({where,data:data as Prisma.WinnerUpdateInput});
  else if(record.model==="photo")await tx.photo.update({where,data:data as Prisma.PhotoUpdateInput});
  else await tx.participant.update({where:{id:record.id},data:data as Prisma.ParticipantUpdateInput});
}
