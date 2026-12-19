"use client";
import CountryFlag from "@/components/CountryFlag";

import { SiteText, SiteValue } from "@/components/VisualContent";

import { useEffect, useState } from "react";
import MediaSlot from "@/components/MediaSlot";
import { type VoteResult } from "@/lib/vote-results";

const STEP=2500;
const WINNER=6000;
export default function ResultReveal({id,result}:{id:string;result:VoteResult}){
  const [elapsed,setElapsed]=useState(0);
  const [ready,setReady]=useState(false);
  const total=result.rows.length*STEP+WINNER;
  const key=`flyvision-reveal:${id}:${result.version}`;
  useEffect(()=>{
    let initial=0;
    try{initial=Math.min(total,Math.max(0,Number(localStorage.getItem(key))||0));}catch{}
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)initial=total;
    setElapsed(initial);setReady(true);
  },[key,total]);
  useEffect(()=>{
    if(!ready||elapsed>=total)return;
    const timer=setInterval(()=>setElapsed(t=>Math.min(total,t+250)),250);
    return ()=>clearInterval(timer);
  },[ready,total,elapsed>=total]);
  useEffect(()=>{if(ready)try{localStorage.setItem(key,String(elapsed));}catch{}},[ready,elapsed,key]);
  const count=Math.min(result.rows.length,Math.floor(elapsed/STEP)+1);
  const winner=result.rows.find(p=>p.id===result.winnerId);
  const completed=elapsed>=total;
  const celebrating=!!winner&&elapsed>=result.rows.length*STEP&&!completed;
  const revealed=new Set(result.rows.slice(0,count).map(p=>p.id));
  const order=[...result.rows].sort((a,b)=>{
    const ac=revealed.has(a.id)?a.count:-1,bc=revealed.has(b.id)?b.count:-1;
    return bc-ac||Number(b.id===result.winnerId)-Number(a.id===result.winnerId)||result.rows.indexOf(a)-result.rows.indexOf(b);
  });
  if(!ready)return <p><SiteText contentId="visual:text:app_vote_ResultReveal:1lstfki" fallback={"Подготавливаем результаты…"}/></p>;
  return <section className="vote-results">
    {celebrating&&winner?<div className="vote-winner"><MediaSlot contentId={`visual:record:participant:${winner.id}:photoUrl`} src={winner.photoUrl} ratio="4 / 3" alt={winner.name}/><div><p><SiteText contentId="visual:text:app_vote_ResultReveal:1asuy23" fallback={"Победитель Flyvision"}/></p><h2><CountryFlag code={winner.countryCode}/> <SiteValue scope="app_vote_ResultReveal" value={winner.name}/></h2><p><SiteValue scope="app_vote_ResultReveal" value={winner.song}/></p><strong>{winner.count}<SiteText contentId="visual:text:app_vote_ResultReveal:yjtp0q" fallback={" голосов"}/></strong>{result.juryReason&&<p><SiteText contentId="visual:text:app_vote_ResultReveal:e8dj73" fallback={"Решение жюри"}/></p>}</div></div>:<>
      <h2><SiteValue scope="app_vote_ResultReveal" value={completed?"Официальные результаты":"Объявление результатов"}/></h2>
      <div className="vote-result-list">{order.map((p,i)=><div className="vote-result-row" key={p.id} style={{order:i}}><span>{i+1}</span><MediaSlot contentId={`visual:record:participant:${p.id}:photoUrl`} src={p.photoUrl} ratio="1 / 1" alt={p.name}/><div><strong><CountryFlag code={p.countryCode}/> <SiteValue scope="app_vote_ResultReveal" value={p.name}/></strong><small><SiteValue scope="app_vote_ResultReveal" value={p.song}/><SiteValue scope="app_vote_ResultReveal" value={completed&&p.id===result.winnerId?" · Победитель":""}/></small></div><b>{revealed.has(p.id)?p.count:"—"}</b></div>)}</div>
    </>}
    {completed&&<button className="fv-button" onClick={()=>setElapsed(0)}><SiteText contentId="visual:text:app_vote_ResultReveal:1mdwzf2" fallback={"Посмотреть объявление ещё раз"}/></button>}
  </section>;
}
