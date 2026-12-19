"use client";
import {useState} from "react";
import {uploadFile} from "@/lib/upload-file";
import {useRouter} from "next/navigation";
type Material={id:string;name:string;bytes:number};
export default function Materials({actId,items,archived}:{actId:string;items:Material[];archived:boolean}){
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const router=useRouter();
  async function send(form:HTMLFormElement){
    setBusy(true);setMessage("");
    try{const file=new FormData(form).get("file");if(!(file instanceof File)||!file.size)throw Error("Выберите файл");await uploadFile("/api/backstage/material",file,actId);form.reset();router.refresh();}
    catch(error){setMessage(error instanceof Error?error.message:"Ошибка загрузки");}
    finally{setBusy(false);}
  }
  async function remove(id:string){
    if(!confirm("Удалить материал?"))return;
    setBusy(true);
    try{const response=await fetch("/api/backstage/material/"+encodeURIComponent(id),{method:"DELETE"});if(!response.ok)throw Error("Не удалось удалить");router.refresh();}
    catch(error){setMessage(error instanceof Error?error.message:"Ошибка");}
    finally{setBusy(false);}
  }
  return <div className="backstage-materials"><h3>Материалы</h3>{items.length===0&&<p>Материалов пока нет.</p>}{items.map(item=><div key={item.id}><a href={"/api/backstage/material/"+item.id}>{item.name}</a><span>{(item.bytes/1024/1024).toFixed(1)} МБ</span>{!archived&&<button type="button" disabled={busy} onClick={()=>remove(item.id)}>Удалить</button>}</div>)}{!archived&&<form onSubmit={e=>{e.preventDefault();void send(e.currentTarget);}}><input type="hidden" name="actId" value={actId}/><label>Добавить материал<input type="file" name="file" required accept="image/jpeg,image/png,image/webp,audio/mpeg,audio/wav,audio/mp4,video/mp4,video/quicktime,application/pdf,.docx,.pptx"/></label><button disabled={busy}>{busy?"Загрузка…":"Загрузить"}</button></form>}{message&&<p role="status">{message}</p>}</div>;
}
