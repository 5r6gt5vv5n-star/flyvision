import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { AdminShell, AdminPageHeading } from "@/components/admin/AdminShell";
import { redirect } from "next/navigation";
import { guestKey,isKnownGuest,makeResult,resultKey,resultSchema,rosterKey,rosterSchema,tiedLeaders,flagForCountry } from "@/lib/vote-results";

export const dynamic="force-dynamic";
async function change(form:FormData){
  "use server";
  const admin=await requireAdmin();
  const id=String(form.get("id")??"");
  const action=String(form.get("action")??"");
  let error="";
  try{
    await prisma.$transaction(async tx=>{
      await tx.$queryRaw`SELECT id FROM "Event" WHERE id=${id} FOR UPDATE`;
      const event=await tx.event.findUnique({where:{id},include:{participants:{where:{visible:true,deletedAt:null},orderBy:[{sortOrder:"asc"},{id:"asc"}]}}});
      if(!event||event.deletedAt||!event.published||event.status==="PAST")throw Error("Этот выпуск завершён.");
      const current=await tx.voting.findUnique({where:{eventId:id}});
      if(current)await tx.$queryRaw`SELECT id FROM "Voting" WHERE id=${current.id} FOR UPDATE`;
      const actual=current?await tx.voting.findUnique({where:{id:current.id}}):null;
      const guestSettings=await tx.siteSetting.findMany({where:{key:{in:event.participants.map(p=>guestKey(p.id))}}});
      const guests=new Set(guestSettings.filter(g=>g.value===true).map(g=>g.key));
      const eligible=event.participants.filter(p=>!guests.has(guestKey(p.id))&&!isKnownGuest(p.name,event.slug)).map(p=>({id:p.id,name:p.name,song:p.song,countryCode:p.countryCode,photoUrl:p.photoUrl}));
      if(action==="OPEN"&&(!actual||actual.state==="DRAFT"||actual.state==="SCHEDULED")){
        if(!eligible.length)throw Error("Сначала добавьте конкурсантов.");
        const other=await tx.voting.findFirst({where:{eventId:{not:id},state:{in:["OPEN","CLOSED","RESULTS"]},event:{status:"LIVE"}}});
        if(other)throw Error("Другой выпуск уже находится в эфире.");
        await tx.event.update({where:{id},data:{status:"LIVE"}});
        const data={state:"OPEN" as const,verification:"BROWSER",opensAt:new Date(),closesAt:null,resultsPublishedAt:null,showVoteCounts:false};
        const voting=actual?await tx.voting.update({where:{id:actual.id},data}):await tx.voting.create({data:{eventId:id,...data}});
        await tx.siteSetting.upsert({where:{key:rosterKey(voting.id)},create:{key:rosterKey(voting.id),value:eligible},update:{value:eligible}});
      }else if(actual&&action==="CLOSED"&&actual.state==="OPEN"){
        const saved=await tx.siteSetting.findUnique({where:{key:rosterKey(actual.id)}});
        const roster=rosterSchema.safeParse(saved?.value);
        const counts=await tx.vote.groupBy({by:["participantId"],where:{votingId:actual.id,confirmedAt:{not:null}},_count:{_all:true}});
        const result=makeResult(roster.success?roster.data:eligible,Object.fromEntries(counts.map(c=>[c.participantId,c._count._all])));
        await tx.siteSetting.upsert({where:{key:resultKey(actual.id)},create:{key:resultKey(actual.id),value:result},update:{value:result}});
        await tx.voting.update({where:{id:actual.id},data:{state:"CLOSED",closesAt:new Date()}});
      }else if(actual&&["JURY","RESULTS"].includes(action)&&actual.state==="CLOSED"){
        const saved=await tx.siteSetting.findUnique({where:{key:resultKey(actual.id)}});
        const parsed=resultSchema.safeParse(saved?.value);
        if(!parsed.success)throw Error("Не найден зафиксированный результат.");
        const result=parsed.data;
        if(action==="JURY"){
          const winnerId=String(form.get("winner")??"");
          const juryReason=String(form.get("reason")??"").trim().slice(0,1000);
          if(result.winnerId||!juryReason||!tiedLeaders(result).some(p=>p.id===winnerId))throw Error("Укажите подтверждённое решение жюри.");
          await tx.siteSetting.update({where:{key:resultKey(actual.id)},data:{value:{...result,winnerId,juryReason}}});
        }else{
          if(!result.winnerId)throw Error("Подтвердите победителя по решению жюри.");
          await tx.voting.update({where:{id:actual.id},data:{state:"RESULTS",resultsPublishedAt:new Date(Date.now()+10000),showVoteCounts:true}});
        }
      }else if(actual&&action==="CORRECT"&&actual.state==="RESULTS"&&actual.resultsPublishedAt&&actual.resultsPublishedAt<=new Date()){
        const saved=await tx.siteSetting.findUnique({where:{key:resultKey(actual.id)}});
        const parsed=resultSchema.safeParse(saved?.value);
        const reason=String(form.get("reason")??"").trim().slice(0,1000);
        const winnerId=String(form.get("winner")??"");
        if(!parsed.success||!reason||form.get("confirmCorrection")!=="on")throw Error("Укажите основание и подтвердите корректировку.");
        const previous=parsed.data;
        const rows=previous.rows.map(p=>{const count=Number(form.get("count-"+p.id));if(!Number.isSafeInteger(count)||count<0||count>10000000)throw Error("Некорректное количество голосов.");return {...p,count};});
        const next={version:previous.version+1,rows,winnerId,juryReason:reason};
        if(!tiedLeaders(next).some(p=>p.id===winnerId))throw Error("Выберите победителя из лидеров.");
        await tx.siteSetting.create({data:{key:resultKey(actual.id)+":version:"+previous.version,value:previous}});
        await tx.siteSetting.update({where:{key:resultKey(actual.id)},data:{value:next}});
        await tx.voting.update({where:{id:actual.id},data:{resultsPublishedAt:new Date()}});
        await tx.adminAuditLog.create({data:{actorEmail:admin.email,action:"result-correction",entity:"voting",entityId:id,details:{reason,version:next.version}}});
      }else throw Error("Состояние конкурса уже изменилось.");
      await tx.adminAuditLog.create({data:{actorEmail:admin.email,action,entity:"voting",entityId:id}});
    },{isolationLevel:"Serializable"});
  }catch(e){error=e instanceof Error?e.message:"Не удалось сохранить состояние";}
  redirect("/admin/live"+(error?"?error="+encodeURIComponent(error.slice(0,200)):""));
}
export default async function Live({searchParams}:{searchParams:Promise<{error?:string}>}){
  const admin=await requireAdmin();
  const {error}=await searchParams;
  const events=await prisma.event.findMany({where:{published:true,deletedAt:null},include:{voting:{include:{_count:{select:{votes:true}}}}},orderBy:{year:"desc"}});
  const snapshots=await prisma.siteSetting.findMany({where:{key:{in:events.flatMap(e=>e.voting?[resultKey(e.voting.id)]:[])}}});
  return <AdminShell email={admin.email} active="live"><AdminPageHeading title="Голосование" description="Ручное управление голосованием и объявлением результатов."/>
    {error&&<p role="alert" className="admin-notice admin-notice--error">{error}</p>}
    {events.map(e=>{
      const v=e.voting;
      const parsed=resultSchema.safeParse(snapshots.find(s=>v&&s.key===resultKey(v.id))?.value);
      const result=parsed.success?parsed.data:null;
      return <section className="admin-panel-card" key={e.id}><h2>{e.year} · {e.city}</h2><p>{v?.state==="OPEN"?"Открыто":v?.state==="CLOSED"?"Голоса зафиксированы":v?.state==="RESULTS"?"Объявление результатов":"До открытия"} · {v?._count.votes??0} голосов</p>
        {e.status!=="PAST"&&<form action={change}><input type="hidden" name="id" value={e.id}/>
          {(!v||v.state==="DRAFT"||v.state==="SCHEDULED")&&<button name="action" value="OPEN">Открыть голосование</button>}
          {v?.state==="OPEN"&&<button name="action" value="CLOSED">Закрыть голосование</button>}
          {v?.state==="CLOSED"&&result&&!result.winnerId&&<><p>Требуется решение жюри: равное количество голосов или ноль голосов.</p><label>Победитель<select name="winner" required><option value="">Выберите</option>{tiedLeaders(result).map(p=><option key={p.id} value={p.id}>{flagForCountry(p.countryCode)} {p.name} · {p.count}</option>)}</select></label><label>Основание решения<textarea name="reason" required/></label><button name="action" value="JURY">Зафиксировать решение жюри</button></>}
          {v?.state==="CLOSED"&&result?.winnerId&&<><p>Победитель: {result.rows.find(p=>p.id===result.winnerId)?.name}</p><button name="action" value="RESULTS">Запустить 10-секундный отсчёт</button></>}
        </form>}
        {result&&<div>{[...result.rows].sort((a,b)=>b.count-a.count).map(p=><p key={p.id}>{flagForCountry(p.countryCode)} {p.name} · {p.count} голосов</p>)}</div>}
        {v?.state==="RESULTS"&&result&&v.resultsPublishedAt&&v.resultsPublishedAt<=new Date()&&<details><summary>Корректировка официальной версии</summary><form action={change}><input type="hidden" name="id" value={e.id}/>{result.rows.map(p=><label key={p.id}>{p.name}<input type="number" min={0} required name={"count-"+p.id} defaultValue={p.count}/></label>)}<label>Победитель<select name="winner" defaultValue={result.winnerId??""}>{result.rows.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>Основание корректировки<textarea name="reason" required/></label><label><input type="checkbox" name="confirmCorrection" required/> Подтверждаю новую официальную версию</label><button name="action" value="CORRECT">Опубликовать корректировку</button></form></details>}
      </section>;
    })}
  </AdminShell>;
}
