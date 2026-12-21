"use client";


import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
export default function CountdownResults({remainingMs}:{remainingMs:number}){
  const [remaining,setRemaining]=useState(remainingMs);
  const router=useRouter();
  useEffect(()=>{
    window.scrollTo(0,0);
    const deadline=performance.now()+Math.max(0,remainingMs);
    const interval=setInterval(()=>{
      const now=Math.max(0,deadline-performance.now());setRemaining(now);
      if(now===0){clearInterval(interval);router.refresh();}
    },100);
    return ()=>clearInterval(interval);
  },[remainingMs,router]);
  const seconds=Math.ceil(remaining/1000);
  return <section className="vote-clock" role="timer"><strong key={seconds}>{seconds}</strong></section>;
}
