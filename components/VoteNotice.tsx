"use client";
import {useEffect,useState, type ReactNode} from "react";
import Link from "next/link";

export default function VoteNotice({initial,children}:{initial:boolean;children:ReactNode}){
  const [open,setOpen]=useState(initial);
  useEffect(()=>{
    const controller=new AbortController();
    async function check(){
      if(document.hidden)return;
      try{
        const response=await fetch("/api/vote?notice=1",{cache:"no-store",signal:controller.signal});
        if(response.ok)setOpen((await response.json()).open);
      }catch{/* Keep the last known state while offline. */}
    }
    const timer=setInterval(check,10000);
    document.addEventListener("visibilitychange",check);
    return ()=>{clearInterval(timer);controller.abort();document.removeEventListener("visibilitychange",check)};
  },[]);
  return open?<Link href="/vote" className="vote-notice">{children}</Link>:null;
}
