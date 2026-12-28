"use client";
import { useUnsavedChanges } from "@/components/admin/useUnsavedChanges";
import LinkArrow from "@/components/LinkArrow";
import {useEffect,useMemo,useRef,useState} from "react";
import Link from "next/link";
import LayoutEditor from "./LayoutEditor";
import {uploadFile} from "@/lib/upload-file";
import {publishVisualChanges} from "./actions";
import type {VisualField,VisualContent} from "@/lib/visual-content";

import {beijingSections} from "@/lib/beijing-sections";
const names:Record<string,string>={...Object.fromEntries(beijingSections.map(s=>[s.path,"Пекин 2027 — "+s.ru])),"/":"Главная","@header":"Общее · Хедер","@footer":"Общее · Футер","@components":"Общие компоненты","@backgrounds":"Фоны и общие ресурсы","/venue":"Площадка","/about":"О нас","/news":"Новости","/media":"Медиатека","/calendar":"Календарь","/china-2027":"Китай 2027","/flyvision-2026":"Ульяновск 2026","/flyvision-2026/groups":"2026 · Отряды","/flyvision-2026/guests":"2026 · Гости","/flyvision-2026/map":"2026 · Глобус","/flyvision-2026/team/[id]":"2026 · Карточки участников","/history-concerts":"История конкурсов","/journey":"Путешествие","/contact":"Контакты","/vote":"Голосование","/privacy":"Конфиденциальность","/terms":"Правила","/tickets":"Билеты","/editions":"Выпуски","/editions/[slug]":"Шаблон выпуска","/editions/[slug]/participants/[id]":"Шаблон участника","/news/[slug]":"Шаблон новости","/search":"Поиск","/flyvision-2026/about":"2026 — О выпуске","/china-2027/about":"2027 · О выпуске","/china-2027/calendar":"2027 · Календарь","/china-2027/participants":"2027 · Участники","/china-2027/news":"2027 · Новости","/china-2027/guests":"2027 · Гости"};
type Draft=Record<string,string|null>;
function Field({field,current,draft,language,onChange,onPhotoSaved,onSave,saving=false}:{field:VisualField;current:string|null;draft:string|null|undefined;language:"ru"|"en";onChange:(value:string|null)=>void;onPhotoSaved:(url:string)=>Promise<void>;onSave?:()=>void;saving?:boolean}){
  const initial=language==="en"&&field.kind==="text"&&(!field.record||field.record.localized)?field.english??field.initial:field.initial;
  const value=draft===null?initial:draft??current??initial;
  const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
  async function upload(file:File){
    setBusy(true);setMessage("Загрузка…");
    try{
      const result=await uploadFile("/api/admin/media",file);
      await onPhotoSaved(result.url);setMessage("Фото опубликовано на сайте");
    }catch(error){setMessage(error instanceof Error?error.message:"Не удалось загрузить");}finally{setBusy(false);}
  }
  const photo=field.kind==="image"||field.kind==="background";
  return <article className="visual-editor-field"><div className="visual-field-title"><strong>{field.label}</strong>{draft!==undefined?<span>Черновик</span>:current!==null&&!field.record&&<span>Изменено</span>}</div>
    {field.kind==="text"?<textarea aria-label={field.label} value={value} onChange={event=>onChange(event.target.value)} rows={Math.min(7,Math.max(2,Math.ceil(value.length/70)))}/>:field.kind==="color"?<div className="visual-color-input"><input type="color" aria-label={field.label} value={value} onChange={event=>onChange(event.target.value)}/><input aria-label={`${field.label}: HEX`} value={value} onChange={event=>onChange(event.target.value)}/></div>:<><div className="visual-editor-photo">{value?<img src={value} alt={field.label}/>:<span>Нет фотографии</span>}</div><label className="visual-upload">{busy?"Загрузка…":"Загрузить и опубликовать фото"}<input type="file" accept="image/*" disabled={busy} onChange={event=>{const file=event.target.files?.[0];if(file)void upload(file);event.target.value="";}}/></label><input aria-label="Адрес изображения" value={value} onChange={event=>onChange(event.target.value)}/></>}
    <div className="visual-field-actions">{onSave&&<button className="admin-primary-button" disabled={saving||draft===undefined} onClick={onSave}>Сохранить текст</button>}{(field.record?draft!==undefined:current!==null||draft!==undefined)&&<button disabled={busy} onClick={()=>onChange(field.record?current:null)}>{field.record?"Отменить правку":"Исходное значение"}</button>}{photo&&value&&<button disabled={busy} onClick={()=>onChange("")}>Убрать фото</button>}<span role="status">{message}</span></div>
  </article>;
}
export default function SiteEditor({fields,initialValues,initialPage="/",textOnly=false}:{fields:VisualField[];initialValues:VisualContent;initialPage?:string;textOnly?:boolean}){
  const [values,setValues]=useState(initialValues),[draft,setDraft]=useState<Draft>({}),[page,setPage]=useState(initialPage),[kind,setKind]=useState(textOnly?"text":"all"),[query,setQuery]=useState(""),[language,setLanguage]=useState<"ru"|"en">("ru"),[device,setDevice]=useState<"desktop"|"phone">("desktop"),[preview,setPreview]=useState(false),[previewPath,setPreviewPath]=useState(initialPage),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  const [selecting,setSelecting]=useState(textOnly);
  const frame=useRef<HTMLIFrameElement>(null),previewArea=useRef<HTMLDivElement>(null);
  const [previewScale,setPreviewScale]=useState(1);
  const viewportWidth=device==="desktop"?1440:390,viewportHeight=device==="desktop"?900:844;
  useEffect(()=>{
    const area=previewArea.current;
    if(!preview||!area)return;
    const resize=()=>setPreviewScale(Math.min(1,area.clientWidth/viewportWidth));
    const observer=new ResizeObserver(resize);observer.observe(area);resize();
    return ()=>observer.disconnect();
  },[preview,viewportWidth,previewPath]);
  const pages=useMemo(()=>[...new Set(fields.flatMap(field=>[field.page,...(field.pages??[])]))].sort((a,b)=>a==="/"?-1:b==="/"?1:(names[a]??a).localeCompare(names[b]??b,"ru")),[fields]);
  const visible=useMemo(()=>fields.filter(field=>(page==="all"||field.page===page||field.pages?.includes(page))&&(kind==="all"&&(!field.id.startsWith("visual:color:field:")||!!query)||kind==="media"&&["image","background"].includes(field.kind)||kind===field.kind)&&(!query||[field.label,field.initial,field.english,values[field.id],values[field.id+":en"],draft[field.id],draft[field.id+":en"],field.page].join(" ").toLowerCase().includes(query.toLowerCase()))).sort((a,b)=>["color","background","image","text"].indexOf(a.kind)-["color","background","image","text"].indexOf(b.kind)),[fields,page,kind,query,values,draft]);
  const count=Object.keys(draft).length;
  useUnsavedChanges(count > 0, "Покинуть редактор? Неопубликованные правки пропадут.");
  function pageName(path:string){
    const record=fields.find(field=>field.record&&(field.page===path||field.pages?.includes(path))&&["titleI18n","name"].includes(field.record.property));
    return names[path]??(record?`${record.record?.model==="news"?"Новость":record.record?.model==="participant"?"Участник":"Выпуск"} · ${record.initial}${path.startsWith("/china-2027/news/")?" · China":""}`:path);
  }
  function update(id:string,value:string|null){setDraft(old=>{const next={...old};if(value===(values[id]??null)||value===""&&values[id]===undefined&&id.startsWith("visual:record:"))delete next[id];else next[id]=value;return next;});setMessage("");}
  async function savePhoto(id:string,url:string){
    const result=await publishVisualChanges([{id,value:url,expected:values[id]??null}]);
    if(!result.ok){update(id,url);throw Error(result.error+". Фото в черновике, сохраните его после обновления.");}
    setValues(old=>({...old,[id]:url}));setDraft(old=>{const next={...old};delete next[id];return next;});setMessage("Фото опубликовано");
    if(frame.current)frame.current.src=frame.current.src;
  }
  const publishedPreview=useRef<Draft>({});
  function sendPreview(){frame.current?.contentWindow?.postMessage({type:"flyvision-visual-preview",language,changes:{...publishedPreview.current,...draft}},window.location.origin);frame.current?.contentWindow?.postMessage({type:"flyvision-layout-select",enabled:selecting},window.location.origin);}
  useEffect(()=>{if(!preview)return;sendPreview();function ready(event:MessageEvent){if(event.origin===window.location.origin&&event.source===frame.current?.contentWindow&&event.data?.type==="flyvision-preview-ready")sendPreview();}window.addEventListener("message",ready);return()=>window.removeEventListener("message",ready);},[preview,draft,previewPath,selecting,language]);
  async function publish(onlyId?:string){
    if(onlyId && !Object.hasOwn(draft,onlyId))return;
    setBusy(true);setMessage("");
    const published=onlyId?{[onlyId]:draft[onlyId]}:{...draft};
    try{
      const result=await publishVisualChanges(Object.entries(published).map(([id,value])=>({id,value,expected:values[id]??null})));
      if(!result.ok){setMessage(result.error);return;}
      setValues(old=>{const next={...old};for(const [id,value] of Object.entries(published)){if(value===null||value===""&&fields.some(field=>field.id===id&&field.record&&["image","background"].includes(field.kind)))delete next[id];else next[id]=value;}return next;});
      setDraft(old=>{const next={...old};for(const [id,value] of Object.entries(published))if(next[id]===value)delete next[id];return next;});
      setMessage("Изменения опубликованы");
      if(onlyId)Object.assign(publishedPreview.current,published);
      else if(frame.current){publishedPreview.current={};frame.current.src=frame.current.src;}
    }catch{setMessage("Не удалось опубликовать изменения");}finally{setBusy(false);}
  }
  function renderText(fieldId:string,fullText?:string){
    const field=fields.find(item=>item.id===fieldId&&item.kind==="text");
    if(!field)return <p>Эта надпись формируется автоматически. Выберите другой текст.</p>;
    const id=language==="en"&&(!field.record||field.record.localized)?field.id+":en":field.id;
    const initial=language==="en"&&id!==field.id?field.english??field.initial:field.initial;
    const value=draft[id]===null?initial:draft[id]??values[id]??(language==="ru"?fullText:undefined)??initial;
    return <>
      <label htmlFor="picked-text-value">Изменить текст <small>{language==="en"?"English":"Русский"}</small></label>
      <textarea key={id} id="picked-text-value" value={value} rows={Math.min(10,Math.max(3,Math.ceil(value.length/65)))} onChange={event=>update(id,event.target.value)}/>
      <div className="visual-field-actions">
        <button type="button" className="admin-primary-button" disabled={busy||draft[id]===undefined} onClick={()=>void publish(id)}>Сохранить текст</button>
        {draft[id]!==undefined&&<button type="button" disabled={busy} onClick={()=>update(id,values[id]??null)}>Отменить правку</button>}
        <span role="status">{message}</span>
      </div>
    </>;
  }
  const validPreview=/^\/(?!\/)(?!admin(?:\/|$)|backstage(?:\/|$)|api(?:\/|$))[A-Za-z0-9_./%\-]*$/.test(previewPath)&&!previewPath.includes("..");
  return <div className={`visual-editor${textOnly?" text-only-editor":""}`}><section className="admin-panel-card visual-editor-controls"><label>Страница<select value={page} onChange={event=>{setPage(event.target.value);if(event.target.value.startsWith("/"))setPreviewPath(event.target.value);}}><option value="all">Весь сайт ({fields.length})</option>{pages.map(p=><option key={p} value={p}>{pageName(p)}</option>)}</select></label>{!textOnly&&<label>Что изменить<select value={kind} onChange={event=>setKind(event.target.value)}><option value="all">Всё</option><option value="text">Тексты</option><option value="media">Фотографии и фоны</option><option value="background">Фоны</option><option value="color">Цвета</option></select></label>}<label>Поиск поля<input placeholder="Название, текст или файл" value={query} onChange={event=>setQuery(event.target.value)}/></label><label>Язык текста<select value={language} onChange={event=>setLanguage(event.target.value as "ru"|"en")}><option value="ru">Русский</option><option value="en">English</option></select></label></section>
  <div className="visual-editor-publish admin-panel-card" data-dirty={count>0}>
    <strong>{count ? `В черновике · ${count}` : "Нет изменений"}</strong>
    <button className="admin-secondary-button" aria-expanded={preview} onClick={()=>setPreview(!preview)}>
      {preview ? "Скрыть просмотр" : "Предпросмотр"}
    </button>
    {count>0 && <>
      <button className="admin-primary-button" disabled={busy} onClick={()=>void publish()}>
        {busy ? "Публикация…" : "Опубликовать всё"}
      </button>
      <button className="admin-secondary-button" disabled={busy} onClick={()=>{
        if(confirm("Отменить все неопубликованные правки на всех страницах?")) {setDraft({});setMessage("");}
      }}>Отменить всё</button>
    </>}
    <span role="status">{message}</span>
  </div>
  {preview&&<section className="visual-preview admin-panel-card"><div className="visual-preview-toolbar"><label>Адрес страницы<input value={previewPath} onChange={event=>setPreviewPath(event.target.value)} placeholder="/china-2027"/></label><button aria-pressed={selecting} onClick={()=>setSelecting(!selecting)}>{selecting?"Завершить выбор":"Выбрать элемент"}</button><button aria-pressed={device==="desktop"} onClick={()=>setDevice("desktop")}>Компьютер</button><button aria-pressed={device==="phone"} onClick={()=>setDevice("phone")}>Телефон</button></div>{validPreview?<div className="visual-preview-area" ref={previewArea}><div className="visual-preview-sized" style={{width:viewportWidth*previewScale,height:viewportHeight*previewScale}}><iframe key={previewPath} ref={frame} title="Предпросмотр страницы" src={previewPath+"?preview=1"} onLoad={sendPreview} style={{width:viewportWidth,height:viewportHeight,transform:`scale(${previewScale})`}}/></div></div>:<p>Укажите адрес существующей публичной страницы без параметров шаблона.</p>}{validPreview&&<LayoutEditor renderText={renderText} frame={frame} path={previewPath} device={device} values={values} draft={draft} update={update} selecting={selecting}/>}</section>}
  <div className="visual-editor-top"><p>{page==="all"?"Весь сайт":pageName(page)} · {visible.length} полей</p>{page.startsWith("/")&&!page.includes("[")&&<Link href={page+"?preview=1"} target="_blank">Открыть страницу <LinkArrow/></Link>}</div>
  {!textOnly&&<div className="visual-editor-links"><Link href="/admin/content">Главный экран и активный выпуск</Link><Link href="/admin/events">Выпуски</Link><Link href="/admin/participants">Участники</Link><Link href="/admin/news">Новости и статьи</Link><Link href="/admin/media">Альбомы и видео</Link></div>}
  <div className={`visual-editor-grid${textOnly?" text-editor-grid":""}`}>{visible.slice(0,page==="all"&&!query?150:visible.length).map(field=>{const id=language==="en"&&field.kind==="text"&&(!field.record||field.record.localized)?field.id+":en":field.id;return <Field key={id} field={field} current={values[id]??null} draft={draft[id]} language={language} onChange={value=>update(id,value)} onPhotoSaved={url=>savePhoto(id,url)} onSave={textOnly?()=>void publish(id):undefined} saving={busy}/>;})}</div>{!visible.length&&<p>Поля не найдены.</p>}{page==="all"&&!query&&visible.length>150&&<p>Выберите страницу или введите запрос, чтобы найти остальные поля.</p>}</div>;
}
