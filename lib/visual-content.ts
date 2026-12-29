import { backgroundPhoto } from "./photos";
export type VisualContent = Record<string,string>;
export type VisualField = {
  id:string;
  kind:"text"|"image"|"background"|"color";
  page:string;
  label:string;
  initial:string;
  english?:string;
  pages?:string[];
  record?:VisualRecord;
};

export function visualHash(value:string){
  let hash=2166136261;
  for(let i=0;i<value.length;i++)hash=Math.imul(hash^value.charCodeAt(i),16777619);
  return (hash>>>0).toString(36);
}

export const assetId=(url:string)=>"visual:image:asset:"+visualHash(url);
export const assetVariable=(url:string)=>"--fv-asset-"+visualHash(url);
export const valueId=(scope:string,value:string)=>"visual:text:value:"+scope+":"+visualHash(value);

export function resolveVisualImage(content:VisualContent,src:string|null|undefined,id?:string){
  if(id&&Object.hasOwn(content,id))return content[id];
  if(src){
    const value=content[assetId(src)];
    if(value!==undefined)return value;
  }
  return src??"";
}

export function replaceBackgroundUrls(content:VisualContent, value:string|undefined, id?:string){
  if(!value)return id&&content[id]?backgroundPhoto(content[id]):value;
  let replaced=false;
  return value.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/g,(match,quoted,single,bare)=>{
    const source=(quoted??single??bare??"").trim();
    const next=resolveVisualImage(content,source,!replaced?id:undefined);
    replaced=true;
    return next?backgroundPhoto(next):"none";
  });
}

export const pageAppearance = [
  { key: "background", label: "Основной цвет фона", initial: "#17121d", variable: "--fv-page-bg" },
  { key: "text", label: "Цвет текста", initial: "#f7f5fa", variable: "--fv-page-text" },
  { key: "accent", label: "Цвет акцента и заголовков", initial: "#ccb9ff", variable: "--fv-page-accent" },
  { key: "glass", label: "Цвет стеклянных кнопок", initial: "#909198", variable: "--fv-page-glass" },
] as const;

export const pageAppearanceId = (page:string, key:string) => `visual:color:${page}:${key}`;
export const pageBackgroundId = (page:string) => `visual:image:page:${page}`;
export function visualPage(pathname:string, pages:string[]) {
  return pages.find(page=>page===pathname) ?? pages.find(page=>{
    const parts=page.split("/"), path=pathname.split("/");
    return parts.length===path.length&&parts.every((part,index)=>part.startsWith("[")||part===path[index]);
  }) ?? pathname;
}

export const fieldColorId=(id:string)=>`visual:color:field:${id}`;

export type VisualRecord = {model:"event"|"news"|"participant"|"video"|"winner"|"photo";id:string;property:string;localized?:boolean;required?:boolean};
export const recordVisualId=(model:VisualRecord["model"],id:string,property:string)=>`visual:record:${model}:${id}:${property}`;
