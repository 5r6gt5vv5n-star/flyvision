"use client";
import { createContext,useContext,useEffect,useState,type ReactNode,type ComponentProps,type CSSProperties } from "react";
import { backgroundPhoto, photoSources } from "@/lib/photos";
import LinkArrow from "./LinkArrow";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {VisualLayout} from "./VisualLayout";
import {LocaleProvider,useLocale} from "./LocaleProvider";
import {publicText} from "@/lib/public-language";
import {resolveVisualImage,replaceBackgroundUrls,valueId,pageAppearance,pageAppearanceId,pageBackgroundId,visualPage,fieldColorId,type VisualContent} from "@/lib/visual-content";

const PreviewText=createContext(false);
const Context=createContext<VisualContent>({});
export function VisualContentProvider({content,children,pages,canPreview=false}:{content:VisualContent;children:ReactNode;pages:string[];canPreview?:boolean}){
  const pathname=usePathname();
  const locale=useLocale();
  const [previewLanguage,setPreviewLanguage]=useState<"ru"|"en"|null>(null);
  const [draft,setDraft]=useState<Record<string,string|null>>({});
  useEffect(()=>{
    if(!canPreview||window.parent===window)return;
    function receive(event:MessageEvent){
      if(event.origin!==window.location.origin||event.source!==window.parent||event.data?.type!=="flyvision-visual-preview")return;
      if(event.data.language==="ru"||event.data.language==="en")setPreviewLanguage(event.data.language);
      if(event.data.changes&&typeof event.data.changes==="object")setDraft(event.data.changes);
    }
    window.addEventListener("message",receive);
    window.parent.postMessage({type:"flyvision-preview-ready"},window.location.origin);
    return ()=>window.removeEventListener("message",receive);
  },[canPreview]);
  const resolved={...content};
  for(const [key,value] of Object.entries(draft)){
    if(value===null)delete resolved[key];
    else if(typeof value==="string")resolved[key]=value;
  }
  useEffect(()=>{
    if(pathname.startsWith("/admin")||pathname.startsWith("/backstage"))return;
    const page=visualPage(pathname,pages), root=document.documentElement;
    const properties:Record<string,string>={};
    for(const item of pageAppearance){
      const color=resolved[pageAppearanceId(pathname,item.key)]??resolved[pageAppearanceId(page,item.key)];
      if(color&&/^#[0-9a-f]{6}$/i.test(color))properties[item.variable]=color;
    }
    const shared=[
      ["@header","glass","--fv-header-glass"], ["@footer","background","--fv-footer-bg"], ["@footer","text","--fv-footer-text"],
    ];
    for(const [section,key,variable] of shared){const color=resolved[pageAppearanceId(section,key)];if(color&&/^#[0-9a-f]{6}$/i.test(color))properties[variable]=color;}
    const background=resolved[pageBackgroundId(pathname)]??resolved[pageBackgroundId(page)];
    if(background)properties["--fv-page-photo"]=backgroundPhoto(background);
    root.toggleAttribute("data-visual-page-photo",!!background);
    for(const [id,value] of Object.entries(resolved)){
      if(id.startsWith("visual:image:asset:"))properties["--fv-asset-"+id.slice("visual:image:asset:".length)]=value?backgroundPhoto(value):"none";
    }
    // Reset server-rendered asset variables during a draft reset as well.
    for(const id of Object.keys(draft))if(id.startsWith("visual:image:asset:")&&draft[id]===null)root.style.removeProperty("--fv-asset-"+id.slice("visual:image:asset:".length));
    for(const [key,value] of Object.entries(properties))root.style.setProperty(key,value);
    return ()=>{for(const key of Object.keys(properties))root.style.removeProperty(key);root.removeAttribute("data-visual-page-photo");};
  },[pathname,pages,content,draft]);
  return <Context.Provider value={resolved}><PreviewText.Provider value={!!previewLanguage}><LocaleProvider locale={previewLanguage??locale}>{children}</LocaleProvider></PreviewText.Provider><VisualLayout pathname={pathname} content={resolved} canPreview={canPreview}/></Context.Provider>;
}
export function useVisualContent(){return useContext(Context);}

function linkLabel(value: ReactNode) {
  if (typeof value !== "string" || !value.includes("↗")) return value;
  return value.split(/↗[\uFE0E\uFE0F]?/).map((part, index) =>
    index === 0 ? part : <span key={index}><LinkArrow/>{part}</span>
  );
}
export function SiteText({contentId,fallback,english}:{contentId:string;fallback:ReactNode;english?:string}){
  const content=useVisualContent(),locale=useLocale(),preview=useContext(PreviewText);
  const localized=locale==="en"?content[contentId+":en"]??english:undefined;
  const value=localized??content[contentId];
  const text=value===undefined?fallback:typeof fallback==="string"?(fallback.match(/^\s*/)?.[0]??"")+value+(fallback.match(/\s*$/)?.[0]??""):value;
  const display=typeof text==="string"?publicText(text,locale):text;
  const color=content[fieldColorId(contentId)];
  if(preview&&typeof display==="string")return <span data-preview-text={contentId} style={{display:"contents",color,WebkitTextFillColor:color}}>{linkLabel(display)}</span>;
  return color?<span style={{color,WebkitTextFillColor:color}}>{linkLabel(display)}</span>:<>{linkLabel(display)}</>;
}
export function SiteValue({scope,value}:{scope:string;value:ReactNode}){
  const content=useVisualContent(),locale=useLocale(),preview=useContext(PreviewText);
  if(typeof value!=="string")return <>{value}</>;
  const id=valueId(scope,value);
  const display=publicText((locale==="en"?content[id+":en"]:undefined)??content[id]??value,locale);
  const color=content[fieldColorId(id)];
  if(preview&&typeof display==="string")return <span data-preview-text={id} style={{display:"contents",color,WebkitTextFillColor:color}}>{linkLabel(display)}</span>;
  return color?<span style={{color,WebkitTextFillColor:color}}>{linkLabel(display)}</span>:<>{linkLabel(display)}</>;
}

export function useSiteImage(src:string|null|undefined,contentId?:string){
  return resolveVisualImage(useVisualContent(),src,contentId);
}

export function SiteImage({src,contentId,...props}:ComponentProps<"img">&{contentId?:string}){
  const actual=useSiteImage(typeof src==="string"?src:undefined,contentId);
  const locale=useLocale();
  const sources = actual && !props.srcSet ? photoSources(actual, props.sizes ?? "100vw") : undefined;
  return actual||src instanceof Blob?<img {...props} {...sources} alt={props.alt?publicText(props.alt,locale):props.alt} src={sources?.src || actual || src}/>:null;
}

function useBackground(style:CSSProperties|undefined,contentId?:string,colorId?:string):CSSProperties|undefined{
  const content=useVisualContent();
  if(!style&&!contentId)return style;
  const originalBackground=typeof style?.background==="string"?style.background:undefined;
  const backgroundImage=style?.backgroundImage||!originalBackground?replaceBackgroundUrls(content,style?.backgroundImage,contentId):undefined;
  const background=originalBackground?replaceBackgroundUrls(content,originalBackground,contentId):undefined;
  const color=(colorId?content[colorId]:undefined)??(contentId?content[fieldColorId(contentId)]:undefined);
  return {...style,...(backgroundImage!==undefined?{backgroundImage}:{}),...(background!==undefined?{background}:{}),...(color?{backgroundColor:color}:{})};
}

type BackdropTag="div"|"section"|"article"|"main"|"header"|"span"|"aside"|"footer"|"figure";
export function SiteBox({as:Element,contentId,colorId,style,...props}:ComponentProps<"div">&{as:BackdropTag;contentId?:string;colorId?:string}){
  const resolved=useBackground(style,contentId,colorId);
  return <Element {...props} style={resolved}/>;
}
export function SiteLink({contentId,style,...props}:ComponentProps<typeof Link>&{contentId?:string}){
  const resolved=useBackground(style,contentId);
  return <Link {...props} style={resolved}/>;
}
