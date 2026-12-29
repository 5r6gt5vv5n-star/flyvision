"use client";
import VoteBackdrop from "./VoteBackdrop";
import { countryName } from "@/lib/countries";
import CountryFlag from "@/components/CountryFlag";

import { SiteText, SiteValue } from "@/components/VisualContent";

import {useLocale} from "@/components/LocaleProvider";
import {publicText} from "@/lib/public-language";
import MediaSlot from "@/components/MediaSlot";
import { useEffect, useRef, useState } from "react";
import { type VotePerson } from "@/lib/vote-results";
export default function VoteClient({id,people}:{id:string;people:VotePerson[]}){
  const locale=useLocale();
  const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[done,setDone]=useState(false),[error,setError]=useState("");
  const [selected,setSelected]=useState<VotePerson|null>(null);
  const storageKey="fv-choice:"+id;
  function choose(person:VotePerson|null){
    setSelected(person);
    try{if(person)sessionStorage.setItem(storageKey,person.id);else sessionStorage.removeItem(storageKey)}catch{}
  }
  const dialog=useRef<HTMLDialogElement>(null);
  const [attempt,retry]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),12000);
    let disposed=false;
    setError("");
    fetch("/api/vote?voting="+encodeURIComponent(id),{cache:"no-store",signal:controller.signal})
      .then(async r=>{
        if(!r.ok)throw Error();
        const status=await r.json();
        if(disposed)return;
        setDone(status.voted===true);
        try{
          const saved=sessionStorage.getItem(storageKey);
          if(!status.voted && saved)setSelected(people.find(p=>p.id===saved)??null);
        }catch{}
        setReady(true);
      })
      .catch(()=>{if(!disposed)setError("Нет соединения")})
      .finally(()=>clearTimeout(timeout));
    return ()=>{disposed=true;clearTimeout(timeout);controller.abort()};
  },[id,attempt]);
  useEffect(()=>{
    if(ready || !error)return;
    const online=()=>retry(n=>n+1);
    window.addEventListener("online",online);
    return ()=>window.removeEventListener("online",online);
  },[ready,error]);
  useEffect(()=>{
    const el=dialog.current;
    if(!selected || !el)return;
    el.showModal();
    el.querySelectorAll("button")[1]?.focus();
    return ()=>el.close();
  },[selected]);
  function cancel(){
    if(!busy){dialog.current?.close();choose(null);setError("")}
  }
  async function vote(p:VotePerson){
    if(busy)return;
    setBusy(true);setError("");
    try{
      const response=await fetch("/api/vote",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({votingId:id,participantId:p.id})});
      const data=await response.json();
      if(!response.ok){setError(data.error??"Не удалось принять голос.");return;}
      setDone(true);choose(null);window.scrollTo(0,0);
    }catch{setError("Не удалось принять голос. Попробуйте ещё раз.");}
    finally{setBusy(false);}
  }
  if(!ready)return <section className="vote-waiting">
    {error ? <><p role="alert">{publicText(error,locale)}</p><button className="fv-button" onClick={()=>retry(n=>n+1)}>{locale==="en"?"Retry":"Повторить"}</button></>
      : <p role="status">{locale==="en"?"Checking voting status…":"Проверяем статус голосования…"}</p>}
  </section>;
  if(done)return <><VoteBackdrop stage="waiting"/><section className="vote-waiting"><h2><SiteText contentId="visual:text:app_vote_VoteClient:1pr4xzi" fallback={"Спасибо за ваш голос!"}/></h2><p><SiteText contentId="visual:text:app_vote_VoteClient:dfphh9" fallback={"Ожидайте официальных результатов."}/></p></section></>;
  return <><p><SiteText contentId="visual:text:app_vote_VoteClient:13ji0qg" fallback={"Выберите один конкурсный номер."}/></p><div className="vote-candidate-grid">{people.map(p=><article key={p.id} className="vote-candidate"><MediaSlot contentId={`visual:record:participant:${p.id}:photoUrl`} src={p.photoUrl} ratio="4 / 3" alt={p.name}/><div className="vote-candidate-copy"><h2><SiteValue scope="app_vote_VoteClient" value={p.name}/></h2><p><CountryFlag code={p.countryCode}/> {countryName(p.countryCode,locale)} · <SiteValue scope="app_vote_VoteClient" value={p.song}/></p><button className="fv-button" disabled={!ready||busy} onClick={()=>choose(p)}><SiteText contentId="visual:text:app_vote_VoteClient:19mxm1g" fallback={"Голосовать"}/></button></div></article>)}</div>
    {selected&&<dialog ref={dialog} className="vote-dialog" aria-labelledby="vote-confirm-title"
      onKeyDown={event=>{
        if(event.key!=="Tab")return;
        const buttons=event.currentTarget.querySelectorAll<HTMLButtonElement>("button:enabled");
        event.preventDefault();
        const i=Array.from(buttons).indexOf(document.activeElement as HTMLButtonElement);
        buttons[(i+(event.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus();
      }}
      onCancel={event=>{event.preventDefault();cancel()}}
      onClick={event=>{
        if(event.target!==event.currentTarget)return;
        const rect=event.currentTarget.getBoundingClientRect();
        if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)cancel();
      }}><h2 id="vote-confirm-title"><SiteText contentId="visual:text:app_vote_VoteClient:isqh" fallback={"Подтвердите голос"}/></h2><p><CountryFlag code={selected.countryCode}/> {countryName(selected.countryCode,locale)} · <SiteValue scope="app_vote_VoteClient" value={selected.name}/> · <SiteValue scope="app_vote_VoteClient" value={selected.song}/></p><p><SiteText contentId="visual:text:app_vote_VoteClient:dv1zfa" fallback={"Отправленный выбор нельзя изменить."}/></p><div><button className="vote-action" disabled={busy} onClick={()=>vote(selected)}><SiteValue scope="app_vote_VoteClient" value={busy?"Отправка…":"Подтвердить"}/></button><button className="vote-action" disabled={busy} onClick={cancel}><SiteText contentId="visual:text:app_vote_VoteClient:vl99rd" fallback={"Отмена"}/></button></div>{error&&<p role="alert">{publicText(error,locale)}</p>}</dialog>}
    {!selected&&error&&<p role="alert">{publicText(error,locale)}</p>}
  </>;
}
