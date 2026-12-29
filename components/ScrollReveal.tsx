"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { animate } from "motion/mini";
import { useTranslate } from "./LocaleProvider";

const revealTargets = [
  ".fv-home-intro",".fv-section-head",".fv-news-item",".fv-participant-card",
  ".fv-city>.fv-container",".fv-archive",".fv-archive-story",".fv-archive-photos>.fv-media-slot",
  ".explore-card",".about-block",".fv-history-card",".journey-map",".journey-history",
  ".fv-media-card",".signature-editorial-card",".guest-tile",".group-entry",
  ".host-info",".china-about-card",".fv-archive-people article",".signature-footer-group"
].join(",");

export default function ScrollReveal() {
  const pathname=usePathname();
  const t=useTranslate();
  const button=useRef<HTMLButtonElement>(null);
  const hidden=/^\/(admin|backstage|maintenance|vote)(\/|$)/.test(pathname);
  useEffect(()=>{
    if(hidden)return;
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    const anchors=Array.from(document.querySelectorAll<HTMLAnchorElement>('.fv-archive-nav a[href^="#"]'))
      .map(link=>({link,section:document.getElementById(link.hash.slice(1))}));
    const ring=button.current?.querySelector("circle");
    let frame=0;
    function update(){
      frame=0;
      const max=document.documentElement.scrollHeight-innerHeight;
      const progress=max>0?Math.min(1,Math.max(0,scrollY/max)):0;
      button.current?.toggleAttribute("data-shown",scrollY>innerHeight*.75);
      ring?.setAttribute("stroke-dashoffset",String(1-progress));
      let current:HTMLAnchorElement|undefined;
      for(const {link,section} of anchors) {
        if(section && section.getBoundingClientRect().top<=Math.max(230,innerHeight*.35))current=link;
      }
      for(const {link} of anchors){
        if(link===current)link.setAttribute("aria-current","location");
        else link.removeAttribute("aria-current");
      }
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(update)}
    update();
    window.addEventListener("scroll",schedule,{passive:true});
    const size=new ResizeObserver(schedule);
    size.observe(document.body);
    const active=new Set<ReturnType<typeof animate>>();
    const stop=()=>{active.forEach(animation=>animation.cancel());active.clear()};
    reduce.addEventListener("change",stop);
    const observer=new IntersectionObserver(entries=>{
      let n=0;
      for(const {target,isIntersecting,boundingClientRect} of entries) {
        if(!isIntersecting)continue;
        observer.unobserve(target);
        // Keep initial content, deep links and restored scroll positions immediately readable.
        if(reduce.matches || boundingClientRect.top<innerHeight*.55 || target.matches(":focus-within"))continue;
        const el=target as HTMLElement;
        const animation=animate(el,{opacity:[.36,1],translate:["0 20px","0 0"]},
          {duration:.48,ease:[.2,.8,.2,1],delay:Math.min(n++*.045,.14)});
        active.add(animation);
        animation.then(()=>{active.delete(animation);el.style.removeProperty("translate");el.style.removeProperty("opacity")});
      }
    },{threshold:0});
    document.querySelectorAll(revealTargets).forEach(el=>observer.observe(el));
    return ()=>{
      observer.disconnect();size.disconnect();stop();reduce.removeEventListener("change",stop);
      cancelAnimationFrame(frame);window.removeEventListener("scroll",schedule);
    };
  },[pathname,hidden]);
  if(hidden)return null;
  return <button ref={button} className="fv-top" type="button" aria-label={t("Наверх","Back to top")} onClick={()=>{
    document.querySelector<HTMLAnchorElement>(".fv-header-logo")?.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  }}>
    <svg viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="22" pathLength="1" strokeDasharray="1" strokeWidth="2" fill="none" stroke="currentColor"/></svg>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" aria-hidden="true"><path d="M5 12l7-7 7 7m-7-7v15"/></svg>
  </button>
}
