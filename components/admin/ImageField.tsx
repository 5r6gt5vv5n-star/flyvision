"use client";
import {useState} from "react";
import MediaSlot from "@/components/MediaSlot";
export default function ImageField({name,label,defaultValue}:{name:string;label:string;defaultValue:string}){
 const [value,setValue]=useState(defaultValue),[busy,setBusy]=useState(false),[error,setError]=useState("");
 return <div className="admin-image-field"><label className="admin-field"><span>{label}</span><input name={name} value={value} onChange={e=>setValue(e.target.value)}/></label>
 {value&&<MediaSlot src={value} ratio="16 / 9" className="admin-image-preview"/>}
 <label className="admin-file-input">{busy?"Загрузка…":"Выбрать фото"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={async e=>{const file=e.target.files?.[0];if(!file)return;setBusy(true);setError("");try{const form=new FormData();form.append("file",file);const response=await fetch("/api/admin/media",{method:"POST",body:form});const result=await response.json();if(!response.ok)throw Error(result.error);setValue(result.url);}catch(e){setError(e instanceof Error?e.message:"Не удалось загрузить фото");}finally{setBusy(false);}}}/></label>{error&&<p role="status">{error}</p>}</div>;
}
