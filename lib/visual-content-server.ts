import { backgroundPhoto } from "./photos";
import {visibilityKey} from "./public-pages";
import {beijingSections,sectionFields} from "./beijing-sections";
import {archiveFields} from "./archive-overview";
import {story,dialogue} from "./about-story";
import "server-only";
import {prisma} from "@/lib/prisma";
import {assetVariable,pageAppearance,pageAppearanceId,pageBackgroundId,fieldColorId,visualPage,type VisualContent,type VisualField} from "./visual-content";
import {layoutPrefix,isPublicLayoutPage,parseLayout} from "./visual-layout";
import fields from "./visual-catalog.json";
import {publicText} from "./public-language";
import {getVisualRecords} from "./visual-records";

const editableHeroFields:VisualField[]=[
 {id:"visual:text:home.hero.title",kind:"text",page:"/",label:"Главный экран · заголовок",initial:"У Китая есть новая песня для Flyvision",english:"China has a new song for Flyvision"},
 {id:"visual:text:home.hero.subtitle",kind:"text",page:"/",label:"Главный экран · описание",initial:"Добро пожаловать в Азию",english:"Welcome to Asia"},
 {id:"visual:image:home.hero.image",kind:"background",page:"/",label:"Главный экран · фотография",initial:"/images/hero-bg-beijing.jpg"},
 {id:"visual:image:home.hero.logo",kind:"image",page:"/",label:"Главный экран · логотип",initial:"/images/china-2027-logo.png"},
 {id:"visual:text:concert.2026.title",kind:"text",page:"/flyvision-2026",label:"Первый экран · заголовок",initial:"ПЕРВЫЙ КОНЦЕРТ"},
 {id:"visual:text:concert.2026.date",kind:"text",page:"/flyvision-2026",label:"Первый экран · дата и место",initial:"16 ИЮНЯ 2026 · УЛЬЯНОВСК · «КОМПАС»"},
 {id:"visual:text:concert.2026.button",kind:"text",page:"/flyvision-2026",label:"Первый экран · кнопка",initial:"ОТКРЫТЬ ГЛОБУС"},
 {id:"visual:image:concert.2026.image",kind:"background",page:"/flyvision-2026",label:"Первый экран · фотография",initial:"/images/flyvision-bg-purple.jpg"},
];
const settingAliases=new Map(editableHeroFields.flatMap(field=>{
 const key=field.id.split(":").at(-1)!;
 return field.kind==="text"?[[field.id,key],[field.id+":en",key+".en"]] as const:[[field.id,key]] as const;
}));
export const visualStorageKey=(id:string)=>settingAliases.get(id)??id;
const additionalHomeFields:VisualField[]=[{id:"visual:text:china.home.calendar",kind:"text",page:"/china-2027",label:"Навигация · календарь",initial:"Календарь",english:"Calendar"},{id:"visual:text:china.home.news",kind:"text",page:"/china-2027",label:"Навигация · новости",initial:"Новости",english:"News"}];
const newTextFields:VisualField[]=[
  {id:"visual:text:archive.guest.back",kind:"text",page:"/flyvision-2026/akylas-ferto",pages:["/flyvision-2026/bzikebi","/flyvision-2026/lady-gaga"],label:"Кнопка возврата к гостям",initial:"Гости концерта",english:"Concert guests"},
  {id:"visual:text:venue.city",kind:"text",page:"/venue",label:"Место проведения · город",initial:"Китай / Пекин",english:"China / Beijing"},
  {id:"visual:text:venue.city.zh",kind:"text",page:"/venue",label:"Город на китайском",initial:"中国 / 北京"},
  {id:"visual:text:venue.contacts",kind:"text",page:"/venue",label:"Заголовок контактов",initial:"Адрес и контакты",english:"Address and contact"},
  {id:"visual:text:venue.address.english",kind:"text",page:"/venue",label:"Адрес на английском",initial:"Russia, Ulyanovsk, Center for Children’s Creativity No. 2"},
  {id:"visual:text:venue.address.zh",kind:"text",page:"/venue",label:"Адрес на китайском",initial:"俄罗斯，乌里扬诺夫斯克市，第二儿童创意中心"},
  {id:"visual:text:venue.phone",kind:"text",page:"/venue",label:"Номер телефона",initial:"+86 137 1629 3796"},
  {id:"visual:text:venue.contact.button",kind:"text",page:"/venue",label:"Кнопка связи с командой",initial:"Связаться с командой",english:"Contact the team"},
  {id:"visual:text:venue.calendar.button",kind:"text",page:"/venue",label:"Кнопка календаря",initial:"Календарь",english:"Calendar"},
  {id:"visual:text:china.calendar.location",kind:"text",page:"/china-2027/calendar",label:"Информация о месте проведения",initial:"Flyvision в Пекине · 2027 · Ульяновск, ЦДТ №2",english:"Flyvision in Beijing · 2027 · Ulyanovsk, Center for Children’s Creativity No. 2"},
];
const voteAppearanceFields:VisualField[]=[
  ["card","Цвет карточек участников","#2a2433"], ["border","Границы карточек","#64536d"], ["button","Цвет кнопок голосования","#8969dc"], ["buttonText","Текст кнопок","#ffffff"],
  ["dialog","Фон окна подтверждения и ожидания","#241d2a"], ["results","Фон строк результатов","#2a2433"], ["countdown","Цифры обратного отсчёта","#f7f5fa"], ["muted","Второстепенный текст","#c0b9cb"],
].map(([key,label,initial])=>({id:`visual:color:vote:${key}`,kind:"color",page:"/vote",label,initial}));
const catalog:VisualField[]=[...(fields as VisualField[]),...sectionFields,...archiveFields,...story.flat(),...dialogue,...editableHeroFields,...additionalHomeFields,...newTextFields,...voteAppearanceFields].map((field:VisualField) => {
  if(field.kind!=="text" || field.english) return field;
  const english=publicText(field.initial,"en");
  return english===field.initial?field:{...field,english};
});
export const visualPages=[...new Set(catalog.flatMap(field=>[field.page,...(field.pages??[])]))].filter(page=>page.startsWith("/"));
const makeAppearanceFields=(page:string):VisualField[]=>[
  ...pageAppearance.map(item=>({id:pageAppearanceId(page,item.key),kind:"color" as const,page,label:item.label,initial:(page.startsWith("/china-2027")||page.startsWith("/editions/china-2027"))?({background:"#201013",text:"#fff3ef",accent:"#ffd661",glass:"#909198"}[item.key]):(page.startsWith("/flyvision-2026")||page.startsWith("/editions/flyvision-2026"))?({background:"#191c37",text:"#f7f5fa",accent:"#bbc8ff",glass:"#909198"}[item.key]):item.initial})),
  {id:pageBackgroundId(page),kind:"background" as const,page,label:"Фотография общего фона страницы",initial:""},
];
const appearanceFields=visualPages.flatMap(makeAppearanceFields);
const elementColors:VisualField[]=catalog.filter(field=>field.kind==="text"||field.kind==="background"&&!field.id.startsWith("visual:image:asset:")).map(field=>({id:fieldColorId(field.id),kind:"color",page:field.page,pages:field.pages,label:`Цвет · ${field.label}`,initial:field.kind==="text"?"#f7f5fa":"#17121d"}));
const sharedColors:VisualField[]=[
 {id:pageAppearanceId("@header","glass"),kind:"color",page:"@header",label:"Цвет стекла Header",initial:"#909198"},
 {id:pageAppearanceId("@footer","background"),kind:"color",page:"@footer",label:"Фон футера",initial:"#101010"},
 {id:pageAppearanceId("@footer","text"),kind:"color",page:"@footer",label:"Текст футера",initial:"#f7f5fa"},
];
export const visualFields=[...catalog,...appearanceFields,...elementColors,...sharedColors];
export const visualFieldById=new Map(visualFields.map(item=>[item.id,item]));
function isPageAppearance(id:string){
  const match= /^visual:color:(\/[^:]*):(background|text|accent|glass)$/.exec(id)??/^visual:image:page:(\/[^:]*)$/.exec(id);
  if(!match||!/^\/[A-Za-z0-9_./%\-]*$/.test(match[1]))return false;
  return visualPages.includes(visualPage(match[1],visualPages));
}
export async function getVisualEditorFields(){
  const records=await getVisualRecords();
  const pages=[...new Set(records.fields.flatMap(field=>[field.page,...(field.pages??[])]))].filter(page=>!visualPages.includes(page));
  return {fields:[...visualFields,...records.fields,...pages.flatMap(makeAppearanceFields)],recordValues:records.values};
}

export async function getVisualContent(publicOnly=false):Promise<VisualContent>{
  if(!process.env.DATABASE_URL)return {};
  try{
    const rows=await prisma.siteSetting.findMany({where:{OR:[{key:{startsWith:"visual:"}},{key:{in:[...settingAliases.values(),...beijingSections.map(s=>visibilityKey(s.path))]}}]},select:{key:true,value:true}});
    const aliasesByStorage=new Map([...settingAliases].map(([id,key])=>[key,id]));
    const values:VisualContent={};
    for(const row of rows){const id=aliasesByStorage.get(row.key)??row.key;if(typeof row.value==="string"&&(visualFieldById.has(id)||isPageAppearance(id)||id.startsWith(layoutPrefix)&&isPublicLayoutPage(id.slice(layoutPrefix.length))&&parseLayout(row.value)!==null||id.endsWith(":en")&&visualFieldById.has(id.slice(0,-3))))values[id]=row.value;}
    if(publicOnly){
      for(const section of beijingSections){
        if(rows.some(row=>row.key===visibilityKey(section.path)&&row.value===true))continue;
        for(const key of Object.keys(values)){
          if(key.includes(":beijing."+section.slug+".")||key.includes(":"+section.path+":")||key.endsWith(":"+section.path))delete values[key];
        }
      }
    }
    return values;
  }catch{return {};}
}

export function visualCssVariables(content:VisualContent){
  const variables:Record<string,string>={};
  for(const field of visualFields){
    if(!field.id.startsWith("visual:image:asset:"))continue;
    const value=content[field.id];
    if(value!==undefined)variables[assetVariable(field.initial)]=value?backgroundPhoto(value):"none";
  }
  return variables;
}
