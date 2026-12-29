"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslate } from "./LocaleProvider";

export default function HorizontalCarousel({children,label}:{children:ReactNode;label:string}) {
  const t=useTranslate();
  const row=useRef<HTMLDivElement>(null);
  const [edges,setEdges]=useState({start:true,end:true});
  useEffect(()=>{
    const el=row.current!;
    const update=()=>setEdges({start:el.scrollLeft<=1,end:el.scrollLeft+el.clientWidth>=el.scrollWidth-1});
    const observer=new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener("scroll",update,{passive:true});
    update();
    return ()=>{observer.disconnect();el.removeEventListener("scroll",update)};
  },[children]);
  function move(direction:number){
    const el=row.current!;
    if(el.childElementCount<2)return;
    const step=el.children[1].getBoundingClientRect().left-el.children[0].getBoundingClientRect().left;
    el.scrollBy({left:step*direction,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  }
  return <div className="fv-carousel" role="region" aria-label={label}>
    <div hidden={edges.start&&edges.end} className="fv-carousel-controls">
      <button type="button" disabled={edges.start} aria-label={t("Предыдущие новости","Previous news")} onClick={()=>move(-1)}>←</button>
      <button type="button" disabled={edges.end} aria-label={t("Следующие новости","Next news")} onClick={()=>move(1)}>→</button>
    </div>
    <div className="fv-news-row" ref={row}>{children}</div>
  </div>;
}
