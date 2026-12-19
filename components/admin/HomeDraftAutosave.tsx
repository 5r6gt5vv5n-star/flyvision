"use client";
import LinkArrow from "@/components/LinkArrow";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {saveHomeDraftAction} from "@/app/admin/actions";
export default function HomeDraftAutosave({initialRevision}:{initialRevision:number}){
 const container=useRef<HTMLDivElement>(null),revision=useRef(initialRevision),saving=useRef(false),pending=useRef(false);
 const [status,setStatus]=useState(initialRevision?"Черновик сохранён":"Изменения будут сохраняться в черновик");
 const [currentRevision,setCurrentRevision]=useState(initialRevision);
 useEffect(()=>{
   const form=container.current?.closest("form");if(!form)return;
   let timer:ReturnType<typeof setTimeout>;
   async function save(){
     if(!form||saving.current){pending.current=true;return;}
     saving.current=true;setStatus("Сохранение черновика…");
     try{const result=await saveHomeDraftAction(new FormData(form),revision.current);if(result.ok){revision.current=result.revision;setCurrentRevision(result.revision);setStatus("Черновик сохранён");}else setStatus(result.error);}
     catch{setStatus("Не удалось сохранить черновик.");}
     finally{saving.current=false;if(pending.current){pending.current=false;void save();}}
   }
   function onInput(){clearTimeout(timer);setStatus("Есть изменения");timer=setTimeout(save,1000);}
   form.addEventListener("input",onInput);form.addEventListener("change",onInput);
   return()=>{clearTimeout(timer);form.removeEventListener("input",onInput);form.removeEventListener("change",onInput);};
 },[]);
 return <div ref={container} className="admin-record-actions"><input type="hidden" name="draftRevision" value={currentRevision}/><span role="status">{status}</span><Link href="/admin/preview" target="_blank">Предпросмотр черновика <LinkArrow/></Link></div>;
}
