"use client";
import CountryFlag from "@/components/CountryFlag";

import { SiteText, SiteValue } from "@/components/VisualContent";

import {useLocale} from "@/components/LocaleProvider";
import {publicText} from "@/lib/public-language";
import MediaSlot from "@/components/MediaSlot";
import { useEffect, useState } from "react";
import { type VotePerson } from "@/lib/vote-results";
export default function VoteClient({id,people}:{id:string;people:VotePerson[]}){
  const locale=useLocale();
  const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[done,setDone]=useState(false),[error,setError]=useState("");
  const [selected,setSelected]=useState<VotePerson|null>(null);
  useEffect(()=>{fetch("/api/vote?voting="+encodeURIComponent(id),{cache:"no-store"}).then(async r=>{if(!r.ok)throw Error();const status=await r.json();setDone(status.voted===true);setReady(true);}).catch(()=>setError("Нет соединения"));},[id]);
  async function vote(p:VotePerson){
    if(busy)return;
    setBusy(true);setError("");
    try{
      const response=await fetch("/api/vote",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({votingId:id,participantId:p.id})});
      const data=await response.json();
      if(!response.ok){setError(data.error??"Не удалось принять голос.");return;}
      setDone(true);setSelected(null);
    }catch{setError("Не удалось принять голос. Попробуйте ещё раз.");}
    finally{setBusy(false);}
  }
  if(done)return <section className="vote-waiting"><h2><SiteText contentId="visual:text:app_vote_VoteClient:1pr4xzi" fallback={"Спасибо за ваш голос!"}/></h2><p><SiteText contentId="visual:text:app_vote_VoteClient:dfphh9" fallback={"Ожидайте официальных результатов."}/></p></section>;
  return <><p><SiteText contentId="visual:text:app_vote_VoteClient:13ji0qg" fallback={"Выберите один конкурсный номер."}/></p><div className="vote-candidate-grid">{people.map(p=><article key={p.id} className="vote-candidate"><MediaSlot contentId={`visual:record:participant:${p.id}:photoUrl`} src={p.photoUrl} ratio="4 / 3" alt={p.name}/><div className="vote-candidate-copy"><h2><SiteValue scope="app_vote_VoteClient" value={p.name}/></h2><p><CountryFlag code={p.countryCode}/> · <SiteValue scope="app_vote_VoteClient" value={p.song}/></p><button className="fv-button" disabled={!ready||busy} onClick={()=>setSelected(p)}><SiteText contentId="visual:text:app_vote_VoteClient:19mxm1g" fallback={"Голосовать"}/></button></div></article>)}</div>
    {selected&&<div className="vote-dialog-backdrop" onClick={()=>!busy&&setSelected(null)}><section className="vote-dialog" role="dialog" aria-modal="true" aria-labelledby="vote-confirm-title" onClick={e=>e.stopPropagation()}><h2 id="vote-confirm-title"><SiteText contentId="visual:text:app_vote_VoteClient:isqh" fallback={"Подтвердите голос"}/></h2><p><CountryFlag code={selected.countryCode}/> <SiteValue scope="app_vote_VoteClient" value={selected.name}/> · <SiteValue scope="app_vote_VoteClient" value={selected.song}/></p><p><SiteText contentId="visual:text:app_vote_VoteClient:dv1zfa" fallback={"Отправленный выбор нельзя изменить."}/></p><div><button autoFocus className="fv-button" disabled={busy} onClick={()=>vote(selected)}><SiteValue scope="app_vote_VoteClient" value={busy?"Отправка…":"Подтвердить"}/></button><button className="vote-cancel" disabled={busy} onClick={()=>setSelected(null)}><SiteText contentId="visual:text:app_vote_VoteClient:vl99rd" fallback={"Отмена"}/></button></div>{error&&<p role="alert">{publicText(error,locale)}</p>}</section></div>}
    {!selected&&error&&<p role="alert">{publicText(error,locale)}</p>}
  </>;
}
