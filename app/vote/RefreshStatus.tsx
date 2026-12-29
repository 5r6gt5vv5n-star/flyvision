"use client";
import {useEffect} from "react";
import {useRouter} from "next/navigation";

export default function RefreshStatus({revision}:{revision?:string}){
  const router=useRouter();
  useEffect(()=>{
    const controller=new AbortController();
    let pending=false;
    async function check(){
      if(document.hidden || pending)return;
      if(revision===undefined){router.refresh();return} // The private desk also displays live counts.
      pending=true;
      try{
        const response=await fetch("/api/vote?status=1",{cache:"no-store",signal:controller.signal});
        if(response.status===403 || response.status===503 ||
           (response.ok && (await response.json()).revision!==revision))router.refresh();
      }catch{/* Retry the read on the next tick. */}
      finally{pending=false}
    }
    const timer=setInterval(check,3000);
    document.addEventListener("visibilitychange",check);
    return ()=>{clearInterval(timer);controller.abort();document.removeEventListener("visibilitychange",check)};
  },[router,revision]);
  return null;
}
