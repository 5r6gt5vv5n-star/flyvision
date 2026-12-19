"use client";

import { useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { initialShowPlan, getShowSummary, clockLabel, durationLabel, showPlanSchema, type ShowPlan, type Cue, type Performance, type Commands } from "@/lib/show-plan";
import { saveShowPlan } from "./actions";
import SceneEditor from "./SceneEditor";
import StageScenePreview from "@/components/StageScenePreview";

const tabs = ["Обзор","Расписание","Номера","Артисты","Переодевания","Сценическое время","Диаграмма занятости","Show Control","Сцены","Свет","Настройки"] as const;
type Tab = typeof tabs[number];
const kindColors: Record<Cue["kind"],string> = {opening:"#828282",performance:"#9b86d2",host:"#6795ba",interview:"#82a990",voting:"#d7aa62",results:"#cc8499",closing:"#aaa"};
const kindNames: Record<Cue["kind"],string> = {opening:"Вступление",performance:"Музыка",host:"Ведущие",interview:"Интервью",voting:"Голосование",results:"Результаты",closing:"Закрытие"};
const timeSettings = [
  ["delay","Задержка",0,900],["opening","Вступление и отсчёт",120,360],
  ["gagaInterview","Интервью Гаги",60,300],["officialOpening","Официальное открытие",120,300],
  ["introduction","Подводки",30,240],["audienceInterview","Интервью зала",120,480],
  ["voting","Голосование",180,600],["results","Результаты",60,300],
  ["closing","Финал",60,300],["minimumChange","Минимум переодевания",180,900],
] as const;
function download(name:string, value:string, mime="text/plain") {
  const url = URL.createObjectURL(new Blob([value],{type:mime}));
  const anchor = document.createElement("a");
  anchor.href=url; anchor.download=name; anchor.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function Section({title,children}:{title:string;children:React.ReactNode}) {
  return <section className="show-card"><h2>{title}</h2>{children}</section>;
}
function Stage({cue}:{cue:Cue}) {
  const color=cue.color;
  return <svg className="show-stage" viewBox="0 0 640 330" role="img" aria-label="Предварительная схема, четыре задних и два передних прибора">
    <rect x="28" y="34" width="584" height="255" rx="14" fill="#141414" stroke="#525252"/>
    <rect x="202" y="48" width="236" height="68" rx="4" fill={cue.id==="countdown"?"#af2222":"#343434"} stroke="#777"/>
    <text x="320" y="78" fill="white" textAnchor="middle" fontSize="13">ЭКРАН</text>
    <text x="320" y="96" fill="white" textAnchor="middle" fontSize="11">{cue.id==="countdown"?"30–0":"Графика"}</text>
    {[80,210,430,560].map((x,i)=><g key={x}><path d={`M${x} 40 L${x-70} 245 L${x+70} 245 Z`} fill={color} opacity=".18"/><circle cx={x} cy="40" r="11" fill={color}/><text x={x} y="22" fill="#ccc" textAnchor="middle" fontSize="11">З{i+1}</text></g>)}
    {[145,495].map((x,i)=><g key={x}><path d={`M${x} 282 L${x-95} 105 L${x+95} 105 Z`} fill={color} opacity=".16"/><circle cx={x} cy="282" r="11" fill={color}/><text x={x} y="312" textAnchor="middle" fill="#ccc" fontSize="11">П{i+1}</text></g>)}
    {Array.from({length:Math.min(cue.performance?.roles.length??(cue.kind==="host"?2:0),8)},(_,i)=><g key={i} transform={`translate(${320+(i-(Math.min(cue.performance?.roles.length??2,8)-1)/2)*38},190)`}><circle cy="-11" r="7" fill="#ddd"/><path d="M0 -3v23m-11 -10 11 -9 11 9m-11 10-10 15m10-15 10 15" stroke="#ddd" strokeWidth="4" strokeLinecap="round"/></g>)}
  </svg>;
}
export default function ShowWorkspace({initialPlan,backstageActs}:{initialPlan:ShowPlan;backstageActs:{id:string;title:string;showPerformanceId:string|null}[]}) {
  const [plan,setPlan]=useState(initialPlan);
  const [saved,setSaved]=useState(JSON.stringify(initialPlan));
  const [tab,setTab]=useState<Tab>("Обзор");
  const [message,setMessage]=useState("");
  const [saving,setSaving]=useState(false);
  const [selectedCue,setSelectedCue]=useState("opening");
  const [running,setRunning]=useState<string|null>(null);
  const [imported,setImported]=useState<ShowPlan|null>(null);
  const [newArtist,setNewArtist]=useState("");
  const summary=useMemo(()=>getShowSummary(plan),[plan]);
  const dirty=JSON.stringify(plan)!==saved;
  const cue=summary.schedule.find(c=>c.id===selectedCue)??summary.schedule[0];
  const cueIndex=summary.schedule.indexOf(cue);
  const activeCue=running?summary.schedule.find(c=>c.id===running)??cue:cue;
  const attachedAct=backstageActs.find(a=>a.showPerformanceId===activeCue.performance?.id);
  const attachedScene=plan.scenes.find(s=>s.target===`performance:${activeCue.performance?.id}`)??plan.scenes.find(s=>attachedAct&&s.target===`backstage:${attachedAct.id}`);
  function patchSettings<K extends keyof ShowPlan["settings"]>(key:K,value:ShowPlan["settings"][K]) {setPlan(p=>({...p,settings:{...p.settings,[key]:value}}));}
  function patchPerformance(id:string,patch:Partial<Performance>) {setPlan(p=>({...p,performances:p.performances.map(act=>act.id===id?{...act,...patch}:act)}));}
  function move(index:number,direction:number) {
    const next=index+direction;
    if(index===0||next<1||next>=plan.performances.length)return;
    setPlan(p=>{const performances=[...p.performances];[performances[index],performances[next]]=[performances[next],performances[index]];return {...p,performances};});
  }
  async function save() {
    const valid=showPlanSchema.safeParse(plan);
    if(!valid.success){setMessage(valid.error.issues[0]?.message??"Проверьте данные.");return;}
    setSaving(true);setMessage("");
    try {
      const result=await saveShowPlan(valid.data);
      if(result.ok){const next={...valid.data,revision:result.revision};setPlan(current=>({...current,revision:result.revision}));setSaved(JSON.stringify(next));setMessage("План сохранён.");}
      else setMessage(result.error);
    } catch {setMessage("Связь с сервером потеряна. Повторите сохранение.");}
    finally{setSaving(false);}
  }
  function updateCommands(patch:Partial<Commands>) {
    const commands={light:cue.light,audio:cue.audio,screen:cue.screen,trigger:cue.trigger,color:cue.color,...patch};
    setPlan(p=>({...p,commands:{...p.commands,[cue.id]:commands}}));
  }
  const metrics = [["Начало",clockLabel(summary.start)],["Конец",clockLabel(summary.end)],["Длительность",durationLabel(summary.duration)],["Музыка",durationLabel(summary.music)],["Конкурсанты",plan.performances.filter(p=>!p.guest).length],["Гости",plan.performances.filter(p=>p.guest).length],["Известные артисты",plan.artists.length],["Конфликты",summary.conflicts]];
  const timeline=<><div className="show-timeline" aria-label="Пропорциональная шкала эпизодов">{summary.schedule.map(c=><button key={c.id} style={{flexGrow:c.duration,background:kindColors[c.kind]}} title={`${clockLabel(c.start)} · ${c.title} · ${durationLabel(c.duration)}`} aria-label={c.title} onClick={()=>{setSelectedCue(c.id);setTab("Show Control");}}/>)}</div><div className="show-legend">{Object.entries(kindNames).map(([k,v])=><span key={k}><i style={{background:kindColors[k as Cue["kind"]]}}/>{v}</span>)}</div></>;
  const scheduleTable=<div className="show-table-scroll"><table><thead><tr><th>CUE</th><th>Начало</th><th>Конец</th><th>Эпизод</th><th>Длительность</th></tr></thead><tbody>{summary.schedule.map(c=><tr key={c.id}><td>{String(c.number).padStart(2,"0")}</td><td>{clockLabel(c.start)}</td><td>{clockLabel(c.end)}</td><td>{c.title}</td><td>{c.id.startsWith("intro-")?<select aria-label={`Длительность подводки CUE ${c.number}`} value={plan.overrides[c.id]??""} onChange={event=>setPlan(p=>{const overrides={...p.overrides};if(event.target.value)overrides[c.id]=Number(event.target.value);else delete overrides[c.id];return {...p,overrides};})}><option value="">Общая · {durationLabel(plan.settings.introduction)}</option>{Array.from({length:8},(_,i)=>(i+1)*30).map(s=><option key={s} value={s}>{durationLabel(s)}</option>)}</select>:durationLabel(c.duration)}</td></tr>)}</tbody></table></div>;
  const sliders=<div className="show-sliders">{timeSettings.map(([key,label,min,max])=><label key={key}><span>{label}</span><strong>{durationLabel(plan.settings[key])}</strong><input type="range" min={min} max={max} step={30} value={plan.settings[key]} onChange={event=>patchSettings(key,Number(event.target.value))}/></label>)}</div>;
  return <div className="show-workspace">
    <div className="show-heading"><div><p>Flyvision China · 2027</p><h1>Управление концертом</h1></div><div className="show-actions"><span>{saving?"Сохранение…":dirty?"Есть изменения":"План сохранён"}</span><button className="show-primary" onClick={save} disabled={!dirty||saving}>Сохранить</button></div></div>
    {message&&<p role="status" className="show-notice">{message}</p>}
    <nav className="show-tabs" aria-label="Управление концертом">{tabs.map(t=><button key={t} aria-current={tab===t?"page":undefined} onClick={()=>setTab(t)}>{t}</button>)}<Link href="/admin/live">Голосование ↗</Link></nav>
    {tab==="Обзор"&&<>
      <div className="show-metrics">{metrics.map(([title,value])=><div key={title}><span>{title}</span><strong>{value}</strong></div>)}</div>
      <p className={summary.overrun>0?"show-warning":"show-notice"}>{summary.overrun>0?`Выход за плановый слот на ${durationLabel(summary.overrun)}.`:"Концерт укладывается в плановый слот."} {summary.minimum!==null&&`Минимальный известный перерыв ${durationLabel(summary.minimum)}.`} Неизвестные составы могут изменить расчёт.</p>
      <Section title="Шкала концерта">{timeline}</Section>
      <div className="show-columns"><Section title="Расписание">{scheduleTable}</Section><Section title="Настройки времени">{sliders}</Section></div>
    </>}
    {tab==="Расписание"&&<Section title="Расписание концерта">{timeline}{scheduleTable}<div className="show-actions"><button onClick={()=>download("Flyvision-расписание.txt",summary.schedule.map(c=>`${String(c.number).padStart(2,"0")}  ${clockLabel(c.start)}–${clockLabel(c.end)}  ${c.title}  ${durationLabel(c.duration)}`).join("\n"))}>Скачать расписание</button><button onClick={()=>window.print()}>Печать</button></div></Section>}
    {tab==="Номера"&&<div className="show-performance-grid">{plan.performances.map((p,index)=><Section title={`${index+1}. ${p.flag} ${p.country}`} key={p.id}><div className="show-actions"><span>{p.guest?"Гость":"Конкурсант"}</span><button aria-label="Переместить выше" disabled={index<=1} onClick={()=>move(index,-1)}>↑</button><button aria-label="Переместить ниже" disabled={index===0||index===8} onClick={()=>move(index,1)}>↓</button></div><label>Название<input value={p.title} onChange={e=>patchPerformance(p.id,{title:e.target.value})}/></label><div className="show-duration"><label>Минуты<input type="number" min={1} max={7} value={Math.floor(p.duration/60)} onChange={e=>patchPerformance(p.id,{duration:Number(e.target.value)*60+p.duration%60})}/></label><label>Секунды<input type="number" min={0} max={59} value={p.duration%60} onChange={e=>patchPerformance(p.id,{duration:Math.floor(p.duration/60)*60+Number(e.target.value)})}/></label></div><label>Состав</label><div className="show-cast">{plan.artists.map(artist=>{const assigned=p.roles.find(r=>r.artistId===artist.id);return <div key={artist.id}><label><input type="checkbox" checked={!!assigned} onChange={e=>patchPerformance(p.id,{roles:e.target.checked?[...p.roles,{artistId:artist.id,role:"Артист"}]:p.roles.filter(r=>r.artistId!==artist.id)})}/>{artist.name}</label>{assigned&&<input aria-label={`Роль: ${artist.name}`} value={assigned.role} onChange={e=>patchPerformance(p.id,{roles:p.roles.map(r=>r.artistId===artist.id?{...r,role:e.target.value}:r)})}/>}</div>;})}</div><label><input type="checkbox" checked={p.castComplete} onChange={e=>patchPerformance(p.id,{castComplete:e.target.checked})}/> Состав подтверждён полностью</label>{!p.castComplete&&<label>Неизвестные роли<textarea value={p.unknownRoles} onChange={e=>patchPerformance(p.id,{unknownRoles:e.target.value})}/></label>}</Section>)}</div>}
    {tab==="Артисты"&&<><Section title="Матрица участия"><div className="show-table-scroll"><table><thead><tr><th>Артист</th>{plan.performances.map((p,i)=><th key={p.id} title={p.title}>{String(i+1).padStart(2,"0")}</th>)}<th>Известно</th></tr></thead><tbody>{plan.artists.map(a=><tr key={a.id}><th>{a.name}</th>{plan.performances.map(p=>{const yes=p.roles.some(r=>r.artistId===a.id);return <td key={p.id} className={yes?"show-positive":!p.castComplete?"show-unknown":""}>{yes?"✓":p.castComplete?"·":"?"}</td>})}<td>{plan.performances.filter(p=>p.roles.some(r=>r.artistId===a.id)).length}</td></tr>)}</tbody></table></div><p className="show-muted">✓ назначен · не назначен ? неполный состав</p></Section><Section title="Редактор артистов"><div className="show-table-scroll"><table><thead><tr><th>Имя</th><th>Индивидуальный порог, минут</th><th>Подготовка, секунд</th></tr></thead><tbody>{plan.artists.map(a=><tr key={a.id}><td><input aria-label="Имя артиста" value={a.name} onChange={e=>setPlan(p=>({...p,artists:p.artists.map(x=>x.id===a.id?{...x,name:e.target.value}:x)}))}/></td><td><input aria-label="Индивидуальный порог" type="number" min={3} max={15} placeholder="Общий" value={a.minimumChange===null?"":a.minimumChange/60} onChange={e=>setPlan(p=>({...p,artists:p.artists.map(x=>x.id===a.id?{...x,minimumChange:e.target.value?Number(e.target.value)*60:null}:x)}))}/></td><td><input aria-label="Подготовка" type="number" min={0} max={900} value={a.preparation} onChange={e=>setPlan(p=>({...p,artists:p.artists.map(x=>x.id===a.id?{...x,preparation:Number(e.target.value)}:x)}))}/></td></tr>)}</tbody></table></div><form className="show-actions" onSubmit={e=>{e.preventDefault();if(!newArtist.trim())return;setPlan(p=>({...p,artists:[...p.artists,{id:crypto.randomUUID(),name:newArtist.trim(),minimumChange:null,preparation:0}]}));setNewArtist("");}}><input aria-label="Новый артист" value={newArtist} onChange={e=>setNewArtist(e.target.value)} placeholder="Имя артиста"/><button>Добавить</button></form></Section></>}
    {tab==="Переодевания"&&<Section title="Интервалы между номерами"><p>Общий норматив {durationLabel(plan.settings.minimumChange)}. Отдельно учтены индивидуальные нормативы и подготовка.</p><div className="show-table-scroll"><table><thead><tr><th>Артист</th><th>Откуда → куда</th><th>Период</th><th>Интервал</th><th>Статус</th></tr></thead><tbody>{summary.changes.map(c=><tr key={c.artist.id+c.previous.id+c.next.id}><td>{c.artist.name}</td><td>{c.previous.title} → {c.next.title}</td><td>{clockLabel(c.previous.end)}–{clockLabel(c.next.start)}</td><td>{durationLabel(c.available)}<div className="show-bar"><i style={{width:Math.min(100,c.available/Math.max(c.required,1)*75)+"%",background:c.conflict?"#e59b66":"#76b68d"}}/></div></td><td className={c.conflict?"show-unknown":"show-positive"}>{c.conflict?`Не хватает ${durationLabel(c.required-c.available)}`:"Достаточно"}</td></tr>)}</tbody></table></div></Section>}
    {tab==="Сценическое время"&&<Section title="Плановое сценическое время"><div className="show-time-list">{summary.artists.map(a=><div key={a.artist.id}><span>{a.artist.name}</span><div className="show-bar"><i style={{width:100*a.total/Math.max(1,summary.artists[0]?.total??1)+"%"}}/></div><strong>{durationLabel(a.total)}</strong><small>{(100*a.total/Math.max(1,summary.duration)).toFixed(1)}%</small></div>)}</div><p>Ведущие — {durationLabel(summary.schedule.filter(c=>c.kind==="host"||c.id==="gaga-interview"||c.id==="results"||c.id==="voting"||c.id==="closing").reduce((sum,c)=>sum+c.duration,0))} общих блоков; корреспондент — {durationLabel(plan.settings.audienceInterview)}.</p></Section>}
    {tab==="Диаграмма занятости"&&<Section title="Занятость артистов"><div className="show-table-scroll"><div className="show-gantt"><div className="show-gantt-row"><strong>Артист</strong><div className="show-gantt-track">{Array.from({length:7},(_,i)=><span key={i} style={{left:i/6*100+"%"}}>{clockLabel(summary.start+Math.round(summary.duration*i/6)).slice(0,5)}</span>)}</div></div>{summary.artists.map(a=><div className="show-gantt-row" key={a.artist.id}><strong>{a.artist.name}</strong><div className="show-gantt-track">{summary.schedule.filter(c=>c.id==="voting"||c.id==="audience").map(c=><i key={c.id} className="show-gantt-block show-gantt-context" style={{left:(c.start-summary.start)/summary.duration*100+"%",width:c.duration/summary.duration*100+"%"}} title={c.title}/>)}{a.intervals.map(c=><i key={c.id} className="show-gantt-block" style={{left:(c.start-summary.start)/summary.duration*100+"%",width:c.duration/summary.duration*100+"%",background:c.color}} title={c.title}/>)}</div></div>)}</div></div><p className="show-muted">Серые интервалы — интервью в зале и голосование. Отображаются подтверждённые назначения.</p></Section>}
    {tab==="Сцены"&&<SceneEditor scenes={plan.scenes} performances={plan.performances} acts={backstageActs} onChange={scenes=>setPlan(p=>({...p,scenes}))}/>}
    {(tab==="Show Control"||tab==="Свет")&&<><Section title="Симуляция CUE"><label>Выбранный эпизод<select value={cue.id} onChange={e=>setSelectedCue(e.target.value)}>{summary.schedule.map(c=><option key={c.id} value={c.id}>{String(c.number).padStart(2,"0")} · {c.title}</option>)}</select></label><div className="show-actions"><button disabled={cueIndex===0} onClick={()=>setSelectedCue(summary.schedule[cueIndex-1].id)}>← Предыдущий</button><button disabled={cueIndex===summary.schedule.length-1} onClick={()=>setSelectedCue(summary.schedule[cueIndex+1].id)}>Следующий →</button><button className="show-primary" onClick={()=>setRunning(cue.id)}>GO · Симуляция</button></div><p>{clockLabel(cue.start)}–{clockLabel(cue.end)} · {durationLabel(cue.duration)} {running&&`· Активный CUE: ${summary.schedule.find(c=>c.id===running)?.title??""}`}</p>{attachedScene?<StageScenePreview scene={attachedScene}/>:<Stage cue={activeCue}/>}<p className="show-muted">Предварительная визуальная схема сцены. Только симуляция.</p></Section><Section title="Команды эпизода"><div className="show-command-grid">{(["light","audio","screen"] as const).map((field,i)=><label key={field}>{["Свет","Звук","Экран"][i]}<textarea value={cue[field]} onChange={e=>updateCommands({[field]:e.target.value})}/></label>)}<label>Запуск<select value={cue.trigger} onChange={e=>updateCommands({trigger:e.target.value as Commands["trigger"]})}><option value="manual">Ручной</option><option value="auto">Автоматический</option></select></label><label>Цвет предварительного просмотра<input type="color" value={cue.color} onChange={e=>updateCommands({color:e.target.value})}/></label></div></Section></>}
    {tab==="Настройки"&&<><Section title="Время концерта"><div className="show-duration">{(["start","targetEnd"] as const).map((key,i)=><label key={key}>{i===0?"Начало слота":"Конец слота"}<input type="time" value={clockLabel(plan.settings[key]).slice(0,5)} onChange={e=>{const [h,m]=e.target.value.split(":").map(Number);if(Number.isFinite(h+m))patchSettings(key,h*3600+m*60);}}/></label>)}</div>{sliders}<label>Интервью зала после номера<select value={plan.settings.audienceAfter} onChange={e=>patchSettings("audienceAfter",e.target.value)}>{plan.performances.slice(1).map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label></Section><Section title="Импорт и экспорт"><div className="show-actions"><button onClick={()=>download("Flyvision-ShowPlan.json",JSON.stringify(plan,null,2),"application/json")}>Экспорт JSON</button><label className="show-file">Импорт JSON<input type="file" accept=".json,application/json" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>500000)throw Error();const result=showPlanSchema.safeParse(JSON.parse(await file.text()));if(!result.success)throw Error();setImported(result.data);setMessage("Файл проверен. Подтвердите импорт.");}catch{setMessage("Файл не соответствует схеме плана.");}e.target.value="";}}/></label><button onClick={()=>{if(window.confirm("Вернуть исходный концертный план?"))setPlan({...initialShowPlan(),revision:plan.revision});}}>Сбросить план</button></div>{imported&&<div className="show-notice"><p>Импорт: {imported.performances.length} номеров, {imported.artists.length} артиста, {durationLabel(getShowSummary(imported).duration)}.</p><div className="show-actions"><button onClick={()=>{setPlan({...imported,revision:plan.revision});setImported(null);setMessage("План импортирован. Сохраните изменения.");}}>Применить</button><button onClick={()=>setImported(null)}>Отмена</button></div></div>}</Section></>}
  </div>;
}
