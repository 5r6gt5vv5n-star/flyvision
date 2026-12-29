"use server";

import { loginAttempt, throttle } from "@/lib/access-control";
import argon2 from "argon2";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clearAdminSession, createAdminSession, requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { adminEnvironmentReady } from "@/lib/admin-env";
import { HOME_DRAFT_KEY,homeFields,parseHomeDraft } from "@/lib/home-editor";
import { winnerBackgroundKey, guestKey, isKnownGuest } from "@/lib/vote-results";

const snapshotJson=(value:unknown):Prisma.InputJsonValue=>JSON.parse(JSON.stringify(value));

const text = (form: FormData, key: string, max = 1000) => String(form.get(key) ?? "").trim().slice(0, max);
const checked = (form: FormData, key: string) => form.get(key) === "on";
const integer = (form: FormData, key: string, fallback = 0) => {
  const parsed = Number.parseInt(text(form, key, 20), 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const imagePath = (value: string) => /^\/(?!\/)[A-Za-z0-9_./%\-]+$/.test(value) && !value.includes("..") ? value : null;

async function audit(actorEmail: string, action: string, entity: string, entityId?: string) {
  await prisma.adminAuditLog.create({ data: { actorEmail, action, entity, entityId } });
}

export async function loginAction(form: FormData) {
  const password = String(form.get("password") ?? "");
  let destination = "/admin/login?error=setup";
  if (!adminEnvironmentReady()) redirect(destination);
  try {
    const attempt = await loginAttempt("admin");
    if (!attempt.allowed) destination = "/admin/login?error=limit";
    else {
      const result = await prisma.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM "AdminUser" WHERE role='ADMIN' FOR UPDATE`;
        const current = await tx.adminUser.findFirst({ where: { role: "ADMIN" } });
        if (!current) return "failed" as const;
        if (current.lockedUntil && current.lockedUntil > new Date()) return "locked" as const;
        if (!password || password.length > 200 || !await argon2.verify(current.passwordHash, password)) {
          const failures = (current.lockedUntil ? 0 : current.failedLoginCount) + 1;
          await tx.adminUser.update({ where: { id: current.id }, data: {
            failedLoginCount: failures, lockedUntil: failures >= 5 ? new Date(Date.now()+15*60*1000) : null,
          } });
          return failures >= 5 ? "locked" as const : "failed" as const;
        }
        await tx.adminUser.update({ where: { id: current.id }, data: { failedLoginCount: 0, lockedUntil: null } });
        return current;
      });
      if (typeof result === "string") {
        await attempt.record(result);
        destination = "/admin/login?error=invalid";
      } else {
        await attempt.record("success");
        await createAdminSession(result);
        destination = "/admin";
      }
    }
  } catch {
    destination = "/admin/login?error=setup";
  }
  redirect(destination);
}

export async function logoutAction() {
  await clearAdminSession();
  redirect("/admin/login");
}

export async function changePasswordAction(form: FormData) {
  const admin = await requireAdmin();
  const current = String(form.get("currentPassword") ?? "");
  const next = String(form.get("newPassword") ?? "");
  if (next.length < 12 || next.length > 200) redirect("/admin/settings?error=length");
  const user = await prisma.adminUser.findUnique({ where: { id: admin.id } });
  if (await throttle("password", admin.id)) redirect("/admin/settings?error=limit");
  if (!user || current.length > 200 || !(await argon2.verify(user.passwordHash, current))) redirect("/admin/settings?error=current");
  const passwordHash = await argon2.hash(next, { type: argon2.argon2id });
  const saved = await prisma.adminUser.updateMany({
    where: { id: admin.id, role: "ADMIN", passwordHash: user.passwordHash },
    data: { passwordHash, failedLoginCount: 0, lockedUntil: null },
  });
  if (!saved.count) redirect("/admin/login");
  await createAdminSession({ id: admin.id, passwordHash });
  await audit(admin.email, "changed-password", "admin-user", admin.id);
  redirect("/admin/settings?saved=1");
}

export async function saveSiteContentAction(form: FormData) {
  const admin = await requireAdmin();
  const values:Record<string,string>={};
  for(const [field,config] of Object.entries(homeFields)){
    const value=text(form,field,config.max);
    if(config.image&&value&&!imagePath(value))redirect("/admin/content?error=image");
    values[field]=value;
  }
  await prisma.$transaction(async tx=>{
    const edition=await tx.event.findFirst({where:{slug:values.homeEdition,published:true,deletedAt:null}});
    if(values.homeEdition&&!edition)throw Error("Выберите опубликованный выпуск.");
    const before=await tx.siteSetting.findMany({where:{key:{in:Object.values(homeFields).map(field=>field.key)}}});
    await tx.contentRevision.create({data:{entity:"home",entityId:"pages",data:snapshotJson(Object.fromEntries(before.map(item=>[item.key,item.value])))}});
    for(const [field,config] of Object.entries(homeFields)){
      await tx.siteSetting.upsert({where:{key:config.key},create:{key:config.key,value:values[field]},update:{value:values[field]}});
    }
    const current=await tx.siteSetting.findUnique({where:{key:HOME_DRAFT_KEY}});
    const draft=parseHomeDraft(current?.value);
    if(draft.revision===Number(form.get("draftRevision")??0))await tx.siteSetting.deleteMany({where:{key:HOME_DRAFT_KEY}});
  },{isolationLevel:"Serializable"});
  await audit(admin.email, "updated", "site-content");
  revalidatePath("/");
  revalidatePath("/flyvision-2026");
  redirect("/admin/content?saved=1");
}

export async function saveEventAction(form: FormData) {
  const admin = await requireAdmin();
  const id = text(form, "id", 80);
  const slug = text(form, "slug", 90).toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-");
  const title = text(form, "title", 140);
  const year = integer(form, "year", 2026);
  const city = text(form, "city", 100);
  const country = text(form, "country", 100);
  const statusValue = text(form, "status", 20);
  const status = ["UPCOMING", "LIVE", "PAST"].includes(statusValue) ? statusValue : "UPCOMING";
  const startsAtValue = text(form, "startsAt", 40);
  const startsAt = startsAtValue ? new Date(startsAtValue) : null;
  if (!slug || !title || !city || !country || year < 1900 || year > 2200) redirect("/admin/events?error=fields");
  if (startsAt && Number.isNaN(startsAt.getTime())) redirect("/admin/events?error=fields");
  const coord=(key:string,min:number,max:number)=>{const value=text(form,key,30);if(!value)return null;const n=Number(value);if(!Number.isFinite(n)||n<min||n>max)redirect("/admin/events?error=fields");return n;};
  const data = {
    slug, titleI18n: { ru: title, en:text(form,"titleEn",140) }, year, city, country,
    published:checked(form,"published"),conceptCity:text(form,"conceptCity",100)||null,conceptCountry:text(form,"conceptCountry",100)||null,
    latitude:coord("latitude",-90,90),longitude:coord("longitude",-180,180),
    logoUrl:imagePath(text(form,"logoUrl",260)),heroUrl:imagePath(text(form,"heroUrl",260)),
    descriptionI18n:{ru:text(form,"description",6000),en:text(form,"descriptionEn",6000)},
    localName: text(form, "localName", 100) || null,
    venue: text(form, "venue", 180) || null,
    startsAt,
    status: status as "UPCOMING" | "LIVE" | "PAST",
    accent: text(form, "accent", 20) || "#806b98",
  };
  const event=await prisma.$transaction(async tx=>{
    if(!id)return tx.event.create({data});
    const old=await tx.event.findUnique({where:{id}});
    if(!old||old.deletedAt)throw Error("Выпуск не найден");
    await tx.contentRevision.create({data:{entity:"event",entityId:id,data:snapshotJson(old)}});
    return tx.event.update({where:{id},data});
  });
  await audit(admin.email, id ? "updated" : "created", "event", event.id);
  revalidatePath("/admin/events");
  redirect("/admin/events?saved=1");
}

export async function saveParticipantAction(form: FormData) {
  const admin = await requireAdmin();
  const id = text(form, "id", 80);
  const eventId = text(form, "eventId", 80);
  const name = text(form, "name", 120);
  const countryCode = text(form, "countryCode", 8).toUpperCase();
  const song = text(form, "song", 160);
  if (!eventId || !name || !countryCode || !song) redirect("/admin/participants?error=fields");
  const background=text(form,"winnerBackground",260);
  if(background&&!imagePath(background))redirect("/admin/participants?error=image");
  const data = {
    eventId, name, countryCode, song,
    photoUrl: imagePath(text(form, "photoUrl", 260)),
    videoUrl: text(form, "videoUrl", 400) || null,
    sortOrder: integer(form, "sortOrder"),
    visible: checked(form, "visible"),
    featured: checked(form, "featured"),
  };
  const participant=await prisma.$transaction(async tx=>{
    const old=id?await tx.participant.findUnique({where:{id}}):null;
    const active=await tx.voting.findFirst({where:{eventId:{in:[eventId,...(old?[old.eventId]:[])]},state:{in:["OPEN","CLOSED","RESULTS"]}}});
    const event = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
    const guest = checked(form, "guest");
    if(active){
      const existingGuest=old&&(isKnownGuest(old.name,event.slug,(await tx.siteSetting.findUnique({where:{key:guestKey(old.id)}}))?.value));
      if(!old||old.eventId!==eventId||old.name!==name||old.countryCode!==countryCode||old.song!==song||old.sortOrder!==data.sortOrder||old.visible!==data.visible||old.featured!==(!guest&&data.featured)||existingGuest!==guest)throw Error("Состав зафиксирован для голосования.");
    }
    if(old)await tx.contentRevision.create({data:{entity:"participant",entityId:id,data:snapshotJson(old)}});
    const item=id?await tx.participant.update({where:{id},data:{...data, featured: !guest && data.featured}}):await tx.participant.create({data:{...data, featured: !guest && data.featured}});
    await tx.siteSetting.upsert({where:{key:guestKey(item.id)},create:{key:guestKey(item.id),value:guest},update:{value:guest}});
    if(form.has("winnerBackground")){
      const key=winnerBackgroundKey(item.id);
      if(background)await tx.siteSetting.upsert({where:{key},create:{key,value:background},update:{value:background}});
      else await tx.siteSetting.deleteMany({where:{key}});
    }
    return item;
  });
  await audit(admin.email, id ? "updated" : "created", "participant", participant.id);
  revalidatePath("/flyvision-2026/groups");
  redirect("/admin/participants?saved=1");
}

export async function saveNewsAction(form: FormData) {
  const admin = await requireAdmin();
  const id = text(form, "id", 80);
  const slug = text(form, "slug", 100).toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-");
  const title = text(form, "title", 180);
  const excerpt = text(form, "excerpt", 500);
  const body = text(form, "body", 12000);
  if (!slug || !title) redirect("/admin/news?error=fields");
  const published = checked(form, "published");
  const schedule = text(form,"publishedAt",30);
  const publishedAt=published?(schedule?new Date(schedule+"Z"):new Date()):null;
  if(publishedAt&&Number.isNaN(publishedAt.getTime()))redirect("/admin/news?error=fields");
  const eventId=text(form,"eventId",80)||null;
  const data = {
    slug,eventId,
    category: text(form, "category", 80) || null,
    href: `/news/${slug}`,
    size: ["big", "small"].includes(text(form, "size", 20)) ? text(form, "size", 20) : "small",
    accent: ["purple", "red"].includes(text(form, "accent", 20)) ? text(form, "accent", 20) : "purple",
    sortOrder: integer(form, "sortOrder"),
    titleI18n: { ru: title,en:text(form,"titleEn",180) },
    excerptI18n: {ru:excerpt,en:text(form,"excerptEn",500)},
    bodyI18n: {ru:body,en:text(form,"bodyEn",12000)},
    coverUrl: imagePath(text(form, "coverUrl", 260)),
    published,
    publishedAt,
  };
  const news=await prisma.$transaction(async tx=>{
    if(!id)return tx.news.create({data});
    const old=await tx.news.findUnique({where:{id}});
    if(!old||old.deletedAt)throw Error("Новость не найдена");
    await tx.contentRevision.create({data:{entity:"news",entityId:id,data:snapshotJson(old)}});
    return tx.news.update({where:{id},data});
  });
  await audit(admin.email, id ? "updated" : "created", "news", news.id);
  revalidatePath("/news");
  revalidatePath(`/news/${slug}`);
  redirect("/admin/news?saved=1");
}

export async function saveVideoAction(form: FormData) {
  const admin = await requireAdmin();
  const id = text(form, "id", 80);
  const url = text(form, "url", 700);
  if (!/^https?:\/\//i.test(url)) redirect("/admin/media?error=url");
  const data = {
    url,
    posterUrl: imagePath(text(form, "posterUrl", 260)),
    titleI18n: { ru: text(form, "title", 180) },
    published: checked(form, "published"),
  };
  const video = id ? await prisma.video.update({ where: { id }, data }) : await prisma.video.create({ data });
  await audit(admin.email, id ? "updated" : "created", "video", video.id);
  revalidatePath("/media");
  redirect("/admin/media?saved=1");
}

export async function saveAlbumAction(form: FormData) {
  const admin = await requireAdmin();
  const id = text(form, "id", 80);
  const title = text(form, "title", 160);
  const enteredPhotoPaths = text(form, "photos", 8000).split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
  const photoPaths = enteredPhotoPaths.map(imagePath);
  if (!title) redirect("/admin/media?error=album");
  if (photoPaths.some((path) => !path)) redirect("/admin/media?error=image");
  let albumId = id;
  if (id) {
    await prisma.album.update({ where: { id }, data: { titleI18n: { ru: title }, published: checked(form, "published") } });
    await prisma.photo.deleteMany({ where: { albumId: id } });
  } else {
    const album = await prisma.album.create({ data: { titleI18n: { ru: title }, published: checked(form, "published") } });
    albumId = album.id;
  }
  const validPhotoPaths = photoPaths.filter((path): path is string => Boolean(path));
  if (validPhotoPaths.length) await prisma.photo.createMany({ data: validPhotoPaths.map((url, sortOrder) => ({ albumId, url, sortOrder })) });
  await audit(admin.email, id ? "updated" : "created", "album", albumId);
  revalidatePath("/media");
  redirect("/admin/media?saved=1");
}

export async function markMessageAction(form: FormData) {
  const admin = await requireAdmin();
  const id = text(form, "id", 80);
  const action = text(form, "action", 20);
  if (action === "delete") {
    await prisma.contactMessage.delete({ where: { id } });
    await audit(admin.email, "deleted", "contact-message", id);
  } else {
    const read = action === "read";
    await prisma.contactMessage.update({ where: { id }, data: { read } });
    await audit(admin.email, read ? "marked-read" : "marked-unread", "contact-message", id);
  }
  revalidatePath("/admin/inbox");
  redirect("/admin/inbox");
}

export async function deleteRecordAction(form: FormData) {
  const admin = await requireAdmin();
  const id = text(form, "id", 80);
  const entity = text(form, "entity", 40);
  const deletedAt=new Date();
  await prisma.$transaction(async tx=>{
    if(entity==="event"){
      const event=await tx.event.findUnique({where:{id},include:{voting:true}});
      if(event?.status==="LIVE"||event?.voting?.state==="OPEN")throw Error("Сначала завершите эфир.");
      await tx.event.updateMany({where:{id},data:{deletedAt}});
    }else if(entity==="participant"){
      const item=await tx.participant.findUnique({where:{id},include:{event:{include:{voting:true}}}});
      if(item?.event.voting?.state==="OPEN")throw Error("Состав голосования зафиксирован.");
      await tx.participant.updateMany({where:{id},data:{deletedAt}});
    }else if(entity==="news")await tx.news.updateMany({where:{id},data:{deletedAt}});
    else if(entity==="video")await tx.video.updateMany({where:{id},data:{deletedAt}});
    else if(entity==="album")await tx.album.updateMany({where:{id},data:{deletedAt}});
    else throw Error("Неизвестный раздел");
  });
  await audit(admin.email, "trashed", entity, id);
  revalidatePath("/admin/events");
  revalidatePath("/admin/participants");
  revalidatePath("/admin/news");
  revalidatePath("/admin/media");
  const destination = entity === "participant" ? "participants" : entity === "video" || entity === "album" ? "media" : entity === "news" ? "news" : "events";
  redirect(`/admin/${destination}`);
}

export async function restoreRecordAction(form:FormData){
  const admin=await requireAdmin();const id=text(form,"id",80),entity=text(form,"entity",40);
  if(entity==="event")await prisma.event.updateMany({where:{id,deletedAt:{not:null}},data:{deletedAt:null}});
  else if(entity==="participant")await prisma.participant.updateMany({where:{id,deletedAt:{not:null}},data:{deletedAt:null}});
  else if(entity==="news")await prisma.news.updateMany({where:{id,deletedAt:{not:null}},data:{deletedAt:null}});
  else if(entity==="video")await prisma.video.updateMany({where:{id,deletedAt:{not:null}},data:{deletedAt:null}});
  else if(entity==="album")await prisma.album.updateMany({where:{id,deletedAt:{not:null}},data:{deletedAt:null}});
  else redirect("/admin/trash");
  await audit(admin.email,"restored",entity,id);
  revalidatePath("/","layout");redirect("/admin/trash");
}
export async function restoreRevisionAction(form:FormData){
  const admin=await requireAdmin();const id=text(form,"id",80);
  const revision=await prisma.contentRevision.findUnique({where:{id}});
  if(!revision||!revision.data||typeof revision.data!=="object"||Array.isArray(revision.data))redirect("/admin/activity");
  const {id:discard,deletedAt:deleted,...data}=revision.data as Record<string,unknown>;
  await prisma.$transaction(async tx=>{
    if(revision.entity==="news"){
      const old=await tx.news.findUnique({where:{id:revision.entityId}});
      if(!old||old.deletedAt)throw Error("Сначала восстановите новость из корзины.");
      await tx.contentRevision.create({data:{entity:"news",entityId:old.id,data:snapshotJson(old)}});
      await tx.news.update({where:{id:old.id},data:{...data,published:false,publishedAt:null} as Prisma.NewsUncheckedUpdateInput});
    }else if(revision.entity==="event"){
      const old=await tx.event.findUnique({where:{id:revision.entityId}});
      if(!old||old.deletedAt||old.status==="LIVE")throw Error("Выпуск недоступен для восстановления.");
      await tx.contentRevision.create({data:{entity:"event",entityId:old.id,data:snapshotJson(old)}});
      await tx.event.update({where:{id:old.id},data:{...data,published:false} as Prisma.EventUncheckedUpdateInput});
    }else if(revision.entity==="home"){
      const current=await tx.siteSetting.findUnique({where:{key:HOME_DRAFT_KEY}});
      const draft=parseHomeDraft(current?.value);
      const values=Object.fromEntries(Object.entries(homeFields).flatMap(([field,config])=>typeof data[config.key]==="string"?[[field,data[config.key] as string]]:[]));
      const next={revision:draft.revision+1,values};
      await tx.siteSetting.upsert({where:{key:HOME_DRAFT_KEY},create:{key:HOME_DRAFT_KEY,value:next},update:{value:next}});
    }else if(revision.entity==="participant"){
      const old=await tx.participant.findUnique({where:{id:revision.entityId},include:{event:{include:{voting:true}}}});
      if(!old||old.deletedAt||old.event.voting?.state==="OPEN")throw Error("Участник недоступен для восстановления.");
      await tx.contentRevision.create({data:{entity:"participant",entityId:old.id,data:snapshotJson({...old,event:undefined})}});
      await tx.participant.update({where:{id:old.id},data:{...data,visible:false} as Prisma.ParticipantUncheckedUpdateInput});
    }
    await tx.adminAuditLog.create({data:{actorEmail:admin.email,action:"restore-revision",entity:revision.entity,entityId:revision.entityId}});
  });
  revalidatePath("/","layout");redirect("/admin/activity");
}

export async function saveTicketAvailabilityAction(form:FormData){
 const admin=await requireAdmin();
 const enabled=checked(form,"ticketEnabled");
 const event=await prisma.event.findFirst({where:{slug:"china-2027",published:true,deletedAt:null}});
 if(enabled&&(!event?.startsAt||!event.venue||event.status==="PAST"))redirect("/admin/settings?error=ticket");
 await prisma.siteSetting.upsert({where:{key:"ticket.china-2027.enabled"},create:{key:"ticket.china-2027.enabled",value:enabled},update:{value:enabled}});
 await audit(admin.email,"ticket-availability","site-content");revalidatePath("/tickets");redirect("/admin/settings?ticket=1");
}

export async function createBackupAction(){
 const admin=await requireAdmin();
 if(process.env.VERCEL==="1"||!process.env.BACKUP_DIR||!process.env.BACKUP_SECRET)redirect("/admin/settings?backup=config");
 const {execFile}=await import("node:child_process");
 const {promisify}=await import("node:util");
 let success=false;
 try{
   await promisify(execFile)(process.execPath,["scripts/backup.mjs"],{cwd:process.cwd(),env:process.env,timeout:15*60*1000,maxBuffer:1024*1024});
   await audit(admin.email,"created","backup");success=true;
 }catch{}
 redirect("/admin/settings?backup="+(success?"ok":"failed"));
}

export async function saveHomeDraftAction(form:FormData,expectedRevision:number){
  await requireAdmin();const values:Record<string,string>={};
  for(const [field,config] of Object.entries(homeFields))values[field]=text(form,field,config.max);
  try{
    const revision=await prisma.$transaction(async tx=>{
      const current=await tx.siteSetting.findUnique({where:{key:HOME_DRAFT_KEY}});
      const draft=parseHomeDraft(current?.value);
      if(draft.revision!==expectedRevision)throw Error("conflict");
      const next={revision:draft.revision+1,values};
      await tx.siteSetting.upsert({where:{key:HOME_DRAFT_KEY},create:{key:HOME_DRAFT_KEY,value:next},update:{value:next}});
      return next.revision;
    },{isolationLevel:"Serializable"});
    return {ok:true as const,revision};
  }catch{return {ok:false as const,error:"Черновик изменён в другой сессии или не сохранён. Обновите страницу."};}
}

export async function saveMaintenanceAction(enabled:boolean,form:FormData){
 const admin=await requireAdmin();
 const message=text(form,"maintenanceMessage",500);
 const value=enabled?(message||"Мы обновляем сайт. Пожалуйста, зайдите немного позже."):"";
 try{await prisma.$transaction(async tx=>{
   await tx.siteSetting.upsert({where:{key:"site.maintenance"},create:{key:"site.maintenance",value},update:{value}});
   await tx.adminAuditLog.create({data:{actorEmail:admin.email,action:"maintenance",entity:"site",details:{enabled}}});
 });}catch{redirect("/admin/settings?maintenance=error");}
 revalidatePath("/","layout");redirect("/admin/settings?maintenance=ok");
}
