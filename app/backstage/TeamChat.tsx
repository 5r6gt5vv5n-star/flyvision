"use client";
import { ThumbsUp, Heart, Smiley, Confetti, Fire } from "@phosphor-icons/react";
import { useCallback,useEffect,useRef,useState } from "react";

type Message={id:string;own:boolean;author:string;text:string;deleted:boolean;createdAt:string;edited:boolean;reply:{author:string;text:string}|null;reactions:{emoji:string;own:boolean}[];delivered:number;read:number};
type Chat={messages:Message[];typing:string[];unread:number;more:boolean};
const reactions = [
  ["👍", ThumbsUp, "Нравится", "#f7ca78"],
  ["❤️", Heart, "Сердце", "#ff839b"],
  ["😂", Smiley, "Смешно", "#ffda79"],
  ["🎉", Confetti, "Поздравляю", "#c5a5ff"],
  ["🔥", Fire, "Огонь", "#ff9866"],
] as const;
export default function TeamChat(){
  const [chat,setChat]=useState<Chat>({messages:[],typing:[],unread:0,more:false});
  const [old,setOld]=useState<Message[]>([]);
  const [text,setText]=useState("");
  const [reply,setReply]=useState<Message|null>(null);
  const [editing,setEditing]=useState<Message|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [more,setMore]=useState<boolean|undefined>();
  const list=useRef<HTMLDivElement>(null);
  const pending=useRef<string|null>(null);
  const lastTyping=useRef(0);
  const delivered=useRef(new Set<string>());
  const read=useRef(new Set<string>());
  const request=useCallback(async(data:object)=>{
    const response=await fetch("/api/backstage/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(data)});
    const result=await response.json();
    if(!response.ok)throw Error(result.error??"Ошибка связи");
  },[]);
  const refresh=useCallback(async()=>{
    try{
      const response=await fetch("/api/backstage/chat",{cache:"no-store"});
      if(response.status===401){window.location.assign("/backstage");return;}
      if(!response.ok)throw Error();
      const next:Chat=await response.json();
      setChat(next);setError("");
      const ids=next.messages.filter(m=>!m.own&&!delivered.current.has(m.id)).map(m=>m.id);
      if(ids.length){await request({action:"receipt",ids,read:false});ids.forEach(id=>delivered.current.add(id));}
    }catch{setError("Нет связи с чатом. Переподключение…");}
  },[request]);
  useEffect(()=>{void refresh();const timer=setInterval(refresh,2000);return()=>clearInterval(timer);},[refresh]);
  const messages=[...old.filter(m=>!chat.messages.some(n=>n.id===m.id)),...chat.messages];
  const lastId=messages.at(-1)?.id;
  useEffect(()=>{
    if(list.current)list.current.scrollTop=list.current.scrollHeight;
  },[lastId]);
  useEffect(()=>{
    const root=list.current;if(!root)return;
    const observer=new IntersectionObserver(entries=>{
      if(document.visibilityState!=="visible")return;
      const ids=entries.filter(e=>e.isIntersecting).map(e=>(e.target as HTMLElement).dataset.messageId!).filter(id=>id&&!read.current.has(id));
      if(ids.length){void request({action:"receipt",ids,read:true}).then(()=>ids.forEach(id=>read.current.add(id))).catch(()=>{});}
    },{root,threshold:.5});
    root.querySelectorAll("[data-message-id]").forEach(el=>observer.observe(el));
    return()=>observer.disconnect();
  },[messages.map(m=>m.id).join(","),request]);
  async function send(){
    if(!text.trim()||busy)return;
    setBusy(true);
    try{
      if(editing)await request({action:"edit",id:editing.id,text});
      else {pending.current??=crypto.randomUUID();await request({action:"send",text,clientId:pending.current,replyToId:reply?.id??null});}
      setText("");setReply(null);setEditing(null);pending.current=null;await refresh();
    }catch(e){setError(e instanceof Error?e.message:"Не удалось отправить");}
    finally{setBusy(false);}
  }
  async function action(data:object){try{await request(data);await refresh();}catch(e){setError(e instanceof Error?e.message:"Не удалось выполнить");}}
  async function loadOlder(){
    const first=messages[0];if(!first)return;
    const root=list.current,before=root?.scrollHeight??0;
    try{const response=await fetch("/api/backstage/chat?before="+encodeURIComponent(first.id),{cache:"no-store"});if(!response.ok)throw Error();const previous:Chat=await response.json();setOld(p=>[...previous.messages,...p]);setMore(previous.more);requestAnimationFrame(()=>{if(root)root.scrollTop+=root.scrollHeight-before;});}catch{setError("Не удалось загрузить историю.");}
  }
  return <section className="backstage-chat team-chat"><h2>Командный чат {chat.unread>0&&<small>· {chat.unread} новых</small>}</h2>
    <div className="backstage-messages" ref={list} aria-label="Сообщения">{(more??chat.more)&&<button onClick={loadOlder}>Ранее</button>}
      {messages.length===0&&<p className="backstage-empty">Сообщений пока нет.</p>}
      {messages.map(m=><article className={`backstage-message${m.own?" team-message-own":""}`} data-message-id={!m.own?m.id:undefined} key={m.id}><div><strong>{m.author}</strong><small>{new Date(m.createdAt).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"})}</small></div>
        {m.reply&&!m.deleted&&<blockquote><strong>{m.reply.author}</strong> {m.reply.text.slice(0,200)}</blockquote>}
        <p>{m.deleted?"Сообщение удалено":m.text}</p>
        {!m.deleted&&<div className="team-message-actions"><button onClick={()=>{setReply(m);setEditing(null);}}>Ответить</button>{m.own&&<><button onClick={()=>{setEditing(m);setReply(null);setText(m.text);}}>Изменить</button><button onClick={()=>{if(confirm("Удалить сообщение?"))void action({action:"delete",id:m.id});}}>Удалить</button></>}<details><summary>Реакции</summary><div>{reactions.map(([emoji,Icon,label,color])=><button key={emoji} title={label} aria-label={label} aria-pressed={m.reactions.some(r=>r.emoji===emoji&&r.own)} onClick={()=>action({action:"react",id:m.id,emoji,active:!m.reactions.some(r=>r.emoji===emoji&&r.own)})}><Icon size={20} color={color} weight="fill" aria-hidden="true"/> {m.reactions.filter(r=>r.emoji===emoji).length||""}</button>)}</div></details></div>}
        {m.own&&!m.deleted&&<small>{m.edited?"Изменено · ":""}{m.read?`Прочитано: ${m.read}`:m.delivered?`Доставлено: ${m.delivered}`:"Отправлено"}</small>}
      </article>)}
    </div>
    {chat.typing.length>0&&<p className="team-typing">{chat.typing.join(", ")} · печатает…</p>}
    {(reply||editing)&&<div className="team-compose-context">{editing?"Редактирование":`Ответ: ${reply?.author}`} <button onClick={()=>{setReply(null);setEditing(null);if(editing)setText("");}}>×</button></div>}
    {error&&<p role="status">{error}</p>}
    <form onSubmit={e=>{e.preventDefault();void send();}}><textarea aria-label="Сообщение" placeholder="Сообщение команде" value={text} maxLength={2000} onChange={e=>{setText(e.target.value);if(Date.now()-lastTyping.current>2500){lastTyping.current=Date.now();void request({action:"typing",active:!!e.target.value.trim()}).catch(()=>{});}}}/><button disabled={busy||!text.trim()}>{editing?"Сохранить":"Отправить"}</button></form>
  </section>;
}
