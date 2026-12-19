"use client";
import { useRef, useState } from "react";
import { uploadFile } from "@/lib/upload-file";
import MediaSlot from "@/components/MediaSlot";

export default function ImageField({name,label,defaultValue,autoSave=false}:{name:string;label:string;defaultValue:string;autoSave?:boolean}){
  const [value,setValue]=useState(defaultValue),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  const inputRef=useRef<HTMLInputElement>(null);
  async function upload(file:File){
    const form=inputRef.current?.form;
    const block=(event:Event)=>{event.preventDefault();setMessage("Дождитесь окончания загрузки.");};
    form?.addEventListener("submit",block,true);
    setBusy(true);setMessage("Загрузка фотографии…");
    try{
      const result=await uploadFile("/api/admin/media",file);
      setValue(result.url);
      // Keep the submitted value current even before the next React render.
      if(inputRef.current)inputRef.current.value=result.url;
      setMessage(autoSave?"Фото загружено, сохраняем…":"Фото загружено. Сохраните изменения.");
      if(autoSave){form?.removeEventListener("submit",block,true);requestAnimationFrame(()=>form?.requestSubmit());}
    }catch(error){setMessage(error instanceof Error?error.message:"Не удалось загрузить фото");}
    finally{setBusy(false);form?.removeEventListener("submit",block,true);}
  }
  return <div className="admin-image-field"><label className="admin-field"><span>{label}</span><input ref={inputRef} name={name} value={value} onChange={event=>setValue(event.target.value)} readOnly={busy}/></label>
    {value&&<MediaSlot src={value} ratio="16 / 9" className="admin-image-preview"/>}
    <label className="admin-file-input">{busy?"Загрузка…":"Выбрать фото"}<input type="file" accept="image/*" disabled={busy} onChange={event=>{const file=event.target.files?.[0];event.target.value="";if(file)void upload(file);}}/></label>
    {message&&<p role="status">{message}</p>}
  </div>;
}
