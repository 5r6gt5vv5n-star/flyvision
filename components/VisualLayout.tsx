"use client";
import {useEffect} from "react";
import {elementSelector,gradientCss,layoutId,parseLayout,styleDeclarations,type ElementStyle,type LayoutRule} from "@/lib/visual-layout";
import type {VisualContent} from "@/lib/visual-content";

function imageLayers(background: string) {
  // Computed backgrounds can contain commas inside color and URL functions.
  const layers: string[] = [];
  let depth = 0, quote = "", start = 0;
  for(let i=0;i<background.length;i++) {
    const char=background[i];
    if(quote) { if(char===quote && background[i-1]!=="\\")quote=""; continue; }
    if(char==='"'||char==="'") quote=char;
    else if(char==="(") depth++;
    else if(char===")") depth--;
    else if(char===","&&depth===0){layers.push(background.slice(start,i).trim());start=i+1;}
  }
  layers.push(background.slice(start).trim());
  return layers.filter(layer=>layer!=="none"&&!/^(?:repeating-)?(?:linear|radial|conic)-gradient\(/i.test(layer));
}
function ruleCss(rule: LayoutRule, style: ElementStyle, photos: string[], originalDisplay: string) {
  const gradient = style.gradient===undefined ? "" : `background-image:${[gradientCss(style.gradient),...photos].filter(Boolean).join(",")||"none"} !important;`;
  const show = style.hidden===false&&!style.display?`display:${originalDisplay==="none"?"block":originalDisplay} !important;`:"";
  return `${rule.selector}{${styleDeclarations(style)}${show}${gradient}}`;
}
export function VisualLayout({pathname,content,canPreview}:{pathname:string;content:VisualContent;canPreview:boolean}) {
  const value=content[layoutId(pathname)];
  useEffect(()=>{
    if(pathname.startsWith("/admin")||pathname.startsWith("/backstage"))return;
    const rules=parseLayout(value)??[];
    if(!rules.length)return;
    const sheet=document.createElement("style");
    const render=()=>{
      sheet.disabled=true;
      const desktop:string[]=[],mobile:string[]=[];
      for(const rule of rules){
        const element=document.querySelector(rule.selector);
        const computed=element?getComputedStyle(element):undefined;
        const photos=computed&&(rule.desktop?.gradient!==undefined||rule.mobile?.gradient!==undefined)?imageLayers(computed.backgroundImage):[];
        if(rule.desktop)desktop.push(ruleCss(rule,rule.desktop,photos,computed?.display??"block"));
        if(rule.mobile)mobile.push(ruleCss(rule,{...rule.desktop,...rule.mobile},photos,computed?.display??"block"));
      }
      sheet.textContent=desktop.join("\n")+`\n@media (max-width: 700px){${mobile.join("\n")}}`;
      sheet.disabled=false;
    };
    document.head.append(sheet);render();
    // Dynamic public sections and image edits may appear after the first render.
    let pending=0;
    function schedule(){if(!pending)pending=requestAnimationFrame(()=>{pending=0;render();});}
    const observer=new MutationObserver(schedule);
    if(rules.some(rule=>rule.desktop?.gradient!==undefined||rule.mobile?.gradient!==undefined||rule.desktop?.hidden===false||rule.mobile?.hidden===false))observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["style","class"]});
    window.addEventListener("resize",schedule);
    return ()=>{observer.disconnect();cancelAnimationFrame(pending);window.removeEventListener("resize",schedule);sheet.remove();};
  },[pathname,value,content]);
  useEffect(()=>{
    if(!canPreview||window.parent===window||pathname.startsWith("/admin")||pathname.startsWith("/backstage"))return;
    let enabled=false;
    let highlighted:HTMLElement|null=null;
    const overlay=document.createElement("div");
    overlay.style.cssText="position:fixed;pointer-events:none;z-index:2147483647;border:2px solid #3478f6;box-sizing:border-box;display:none";
    document.body.append(overlay);
    function updateOverlay(element:HTMLElement|null){
      highlighted=element;
      if(!element){overlay.style.display="none";return;}
      const rect=element.getBoundingClientRect();
      Object.assign(overlay.style,{display:"block",left:`${rect.left}px`,top:`${rect.top}px`,width:`${rect.width}px`,height:`${rect.height}px`});
    }
    function receive(event:MessageEvent){
      if(event.origin!==window.location.origin||event.source!==window.parent||event.data?.type!=="flyvision-layout-select")return;
      enabled=event.data.enabled===true;
      if(!enabled)updateOverlay(null);
      if(enabled&&typeof event.data.selector==="string"){
        try { const target=document.querySelector(event.data.selector); if(target instanceof HTMLElement)updateOverlay(target); }
        catch { updateOverlay(null); }
      }
    }
    const sizeObserver=new ResizeObserver(()=>reposition());
    function choose(event:MouseEvent){
      if(!enabled||!(event.target instanceof Element))return;
      let element:Element|null=event.target;
      while(element&&!(element instanceof HTMLElement))element=element.parentElement;
      if(!(element instanceof HTMLElement)||element===overlay||!document.body.contains(element))return;
      const marker=element.closest<HTMLElement>("[data-preview-text]");
      const selected=marker?.parentElement??element;
      event.preventDefault();event.stopImmediatePropagation();updateOverlay(selected);
      sizeObserver.disconnect();sizeObserver.observe(selected);
      const elements=[];
      for(let node:HTMLElement|null=selected;node;node=node.parentElement){
        const label=node.localName+(node.classList.length?" · "+Array.from(node.classList).slice(0,2).join(" "):"");
        const direct=node===selected?marker:null;
        const fields=node.querySelectorAll<HTMLElement>("[data-preview-text]");
        const field=direct??(fields.length===1&&node.textContent?.trim()===fields[0].textContent?.trim()?fields[0]:null);
        elements.push({selector:elementSelector(node),label,fieldId:field?.dataset.previewText,fullText:field?.textContent?.trim(),text:(node.innerText||node.getAttribute("alt")||"").trim().slice(0,70)});
        if(node===document.body)break;
      }
      window.parent.postMessage({type:"flyvision-layout-picked",pathname,elements},window.location.origin);
    }
    function reposition(){ if(highlighted)updateOverlay(highlighted.isConnected?highlighted:null); }
    window.addEventListener("message",receive);document.addEventListener("click",choose,true);window.addEventListener("scroll",reposition,true);window.addEventListener("resize",reposition);
    return ()=>{sizeObserver.disconnect();window.removeEventListener("message",receive);document.removeEventListener("click",choose,true);window.removeEventListener("scroll",reposition,true);window.removeEventListener("resize",reposition);overlay.remove();};
  },[pathname,canPreview]);
  return null;
}
