"use client";
import { SiteText } from "@/components/VisualContent";

import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
export default function CountdownResults({remainingMs}:{remainingMs:number}){
  const [remaining,setRemaining]=useState(remainingMs);
  const router=useRouter();
  useEffect(()=>{
    const deadline=performance.now()+Math.max(0,remainingMs);
    const interval=setInterval(()=>{
      const now=Math.max(0,deadline-performance.now());setRemaining(now);
      if(now===0){clearInterval(interval);router.refresh();}
    },100);
    return ()=>clearInterval(interval);
  },[remainingMs,router]);
  return <section className="vote-waiting"><h2><SiteText contentId="visual:text:app_vote_CountdownResults:d1mjiw" fallback={"Результаты через"}/></h2><strong>{Math.ceil(remaining/1000)}</strong><p><SiteText contentId="visual:text:app_vote_CountdownResults:1veqnnq" fallback={"Приготовьтесь к объявлению результатов."}/></p></section>;
}
