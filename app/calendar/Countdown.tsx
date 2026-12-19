"use client";
import { SiteValue } from "@/components/VisualContent";

import {useEffect,useState} from "react";
import {useLocale} from "@/components/LocaleProvider";
export default function Countdown({targetDate,title}:{targetDate:string;title:string}){
 const locale=useLocale();
 const [remaining,setRemaining]=useState<number|null>(null);
 useEffect(()=>{const update=()=>setRemaining(Math.max(0,Date.parse(targetDate)-Date.now()));update();const timer=setInterval(update,1000);return()=>clearInterval(timer);},[targetDate]);
 if(remaining===null||remaining<=0)return null;
 const seconds=Math.floor(remaining/1000);
 const units=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];
 const labels=locale==="en"?["days","hours","minutes","seconds"]:["дни","часы","минуты","секунды"];
 return <section className="fv-home-countdown fv-container"><h2><SiteValue scope="app_calendar_Countdown" value={locale==="en"?"Until ":"До "}/><SiteValue scope="app_calendar_Countdown" value={title}/></h2><div className="fv-countdown-values">{units.map((value,i)=><div key={i}><strong>{String(value).padStart(2,"0")}</strong><span>{labels[i]}</span></div>)}</div></section>;
}
