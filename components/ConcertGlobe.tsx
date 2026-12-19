"use client";
import {publicText} from "@/lib/public-language";
import {useLocale} from "@/components/LocaleProvider";

import { SiteText, SiteValue } from "@/components/VisualContent";

import MediaSlot from "@/components/MediaSlot";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CountryFlag from "./CountryFlag";
import land from "@/lib/globe-land.json";

export type GlobeStop = {
  id: string; country: string; lat: number; lon: number;
  photo: string; description: string; href: string; number?: string; countryCode?: string;
};
const rad = Math.PI / 180;
// Equal-distance land samples from Natural Earth's public-domain 1:110m outline.
const samples = land.map(([lon, lat]) => [lon * rad, Math.cos(lat * rad), Math.sin(lat * rad)]);
export default function ConcertGlobe({ stops, title, intro, route = false }: {
  stops: GlobeStop[]; title: string; intro: string; route?: boolean;
}) {
  const uiLocale=useLocale();

  const router=useRouter();
  const [selectedId,setSelectedId]=useState<string|null>(null);
  const selected=stops.find(stop=>stop.id===selectedId);
  const orientationKey="flyvision-globe:"+title;
  const [paused, setPaused] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const markers = useRef<(HTMLButtonElement | null)[]>([]);
  const angle = useRef(stops.find(p=>p.id==="venue")?.lon??stops[0]?.lon??0);
  const velocity=useRef(0);
  const target = useRef<number | null>(null);
  const drag = useRef<number | null>(null);
  useEffect(()=>{
    try{const value=sessionStorage.getItem(orientationKey);if(value!==null&&Number.isFinite(Number(value)))angle.current=Number(value);}catch{}
  },[orientationKey]);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPaused(media.matches);
    sync(); media.addEventListener("change",sync);
    return () => media.removeEventListener("change",sync);
  }, []);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    let frame = 0, last = 0;
    const tilt = 42*rad, cs = Math.cos(tilt), sn = Math.sin(tilt);
    function draw(time: number) {
      if (!ctx) return;
      const dt = Math.min(64,time-last); last=time;
      if (target.current !== null) {
        const d = ((target.current-angle.current+540)%360+360)%360-180;
        angle.current += d * (1-Math.exp(-dt/180));
        if (Math.abs(d)<.15) { angle.current=target.current; target.current=null; }
      } else if(drag.current===null&&Math.abs(velocity.current)>.015){
        angle.current+=velocity.current*dt/16;velocity.current*=Math.exp(-dt/120);
      }else if (!paused && drag.current===null) angle.current=(angle.current+dt*.0028)%360;
      function project(lon:number, cosLat:number, sinLat:number) {
        const a=lon-angle.current*rad, front=cosLat*Math.cos(a);
        return [300+284*cosLat*Math.sin(a),300-284*(sinLat*cs-front*sn),sinLat*sn+front*cs];
      }
      ctx.clearRect(0,0,600,600);
      ctx.fillStyle=title.includes("2027")?"#f7be84":"#c1b1ed"; ctx.beginPath();
      for (const [lon,c,s] of samples) {
        const [x,y,z]=project(lon,c,s);
        if(z<=0) continue;
        const r=.8+1.25*z; ctx.moveTo(x+r,y); ctx.arc(x,y,r,0,2*Math.PI);
      }
      ctx.fill();
      if(route&&stops.length>=2) {
        const [a,b]=stops;
        ctx.beginPath(); let visible=false;
        for(let i=0;i<=60;i++) {
          const t=i/60, lat=(a.lat+(b.lat-a.lat)*t+7*Math.sin(t*Math.PI))*rad;
          const [x,y,z]=project((a.lon+(b.lon-a.lon)*t)*rad,Math.cos(lat),Math.sin(lat));
          if(z>0){ if(visible) ctx.lineTo(x,y); else ctx.moveTo(x,y); } visible=z>0;
        }
        ctx.strokeStyle="#ffe0bd"; ctx.lineWidth=2; ctx.stroke();
      }
      stops.forEach((p,i)=>{
        const el=markers.current[i]; if(!el)return;
        const [x,y,z]=project(p.lon*rad,Math.cos(p.lat*rad),Math.sin(p.lat*rad));
        el.style.left=x/6+"%"; el.style.top=y/6+"%"; el.hidden=z<=.01;
      });
      frame=requestAnimationFrame(draw);
    }
    const observer=new IntersectionObserver(([entry])=>{
      cancelAnimationFrame(frame);
      if(entry.isIntersecting) frame=requestAnimationFrame(draw);
    });
    observer.observe(canvas.current!);
    return ()=>{observer.disconnect();cancelAnimationFrame(frame);};
  },[paused,stops,route,title]);
  function choose(p: GlobeStop) {
    try{sessionStorage.setItem(orientationKey,String(p.lon));}catch{}
    if(matchMedia("(max-width:767px)").matches){router.push(p.href);return;}
    setSelectedId(p.id);setPaused(true);velocity.current=0;
    if(matchMedia("(prefers-reduced-motion: reduce)").matches){angle.current=p.lon;target.current=null;}
    else target.current=p.lon;
  }
  if(!stops.length)return <p><SiteText contentId="visual:text:components_ConcertGlobe:1swp5xn" fallback={"Нет точек для выбранного фильтра."}/></p>;
  return <section className={`orbit-layout${selected?" orbit-layout--selected":""}${title.includes("2027")?" orbit-layout--china":""}`}>
    <div className="orbit-intro"><h1><SiteValue scope="components_ConcertGlobe" value={title}/></h1><p>{publicText(intro,uiLocale)}</p></div>
    <div className="orbit-stage">
      <div className="orbit-sphere">
        <canvas width={600} height={600} ref={canvas} aria-label={publicText("Вращающийся земной шар",uiLocale)} onPointerDown={e=>{drag.current=e.clientX;target.current=null;velocity.current=0;e.currentTarget.setPointerCapture(e.pointerId);}}
          onPointerMove={e=>{if(drag.current!==null){const delta=-(e.clientX-drag.current)*.5;angle.current+=delta;velocity.current=delta;drag.current=e.clientX;}}}
          onPointerUp={()=>{drag.current=null;if(matchMedia("(prefers-reduced-motion: reduce)").matches)velocity.current=0;try{sessionStorage.setItem(orientationKey,String(angle.current));}catch{}}} onPointerCancel={()=>{drag.current=null;velocity.current=0;}} onLostPointerCapture={()=>{drag.current=null;}}/>
        {stops.map((p,i)=><button key={p.id} ref={el=>{markers.current[i]=el;}} className="orbit-pin" aria-label={publicText(p.country,uiLocale)} title={publicText(p.country,uiLocale)} aria-pressed={p.id===selectedId} onClick={()=>choose(p)} />)}
      </div>
      <button className="orbit-play" onClick={()=>setPaused(!paused)}><SiteValue scope="components_ConcertGlobe" value={paused?"Вращать глобус":"Остановить вращение"}/></button>
    </div>
    <label className="orbit-picker"><SiteText contentId="visual:text:components_ConcertGlobe:14ood89" fallback={"Выберите точку"}/><select value={selectedId??""} onChange={e=>{const stop=stops.find(p=>p.id===e.target.value);if(stop)choose(stop);else setSelectedId(null);}}><option value="">{publicText("Все участники",uiLocale)}</option>{stops.map(p=><option key={p.id} value={p.id}><SiteValue scope="components_ConcertGlobe" value={p.country}/></option>)}</select></label>
    {selected&&<div className="orbit-detail"><button className="orbit-close" type="button" aria-label={publicText("Закрыть сведения",uiLocale)} onClick={()=>{setSelectedId(null);setPaused(false);}}>×</button>
      <article key={selected.id}><MediaSlot src={selected.photo} ratio="3 / 2" className="orbit-detail-photo"/><div className="orbit-detail-copy">{selected.number && <small><SiteValue scope="components_ConcertGlobe" value={selected.number}/></small>}<h2>{selected.countryCode&&<CountryFlag code={selected.countryCode}/>} <SiteValue scope="components_ConcertGlobe" value={selected.country}/></h2><p><SiteValue scope="components_ConcertGlobe" value={selected.description}/></p><Link href={selected.href}><SiteText contentId="visual:text:components_ConcertGlobe:1qf7mea" fallback={"Подробнее →"}/></Link></div></article>
    </div>}
  </section>;
}
