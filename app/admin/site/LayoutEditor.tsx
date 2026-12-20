"use client";
import {useEffect,useState,useRef,type ReactNode,type RefObject} from "react";
import {layoutId,parseLayout,isPublicLayoutPage,type ElementStyle,type LayoutRule} from "@/lib/visual-layout";

type ElementChoice={selector:string;label:string;text:string;fieldId?:string;fullText?:string};
type Props={frame:RefObject<HTMLIFrameElement|null>;path:string;device:"desktop"|"phone";values:Record<string,string>;draft:Record<string,string|null>;update:(id:string,value:string|null)=>void;selecting:boolean;renderText:(fieldId:string,fullText?:string)=>ReactNode};
const numberGroups:[string,[keyof ElementStyle,string,number?,number?,number?][]][]=[
  ["Текст",[["fontSize","Размер, px",1,300],["lineHeight","Межстрочный интервал",0.5,5,0.1],["letterSpacing","Межбуквенный, px",-30,100,0.5]]],
  ["Внешние отступы, px",[["marginTop","Сверху"],["marginRight","Справа"],["marginBottom","Снизу"],["marginLeft","Слева"]]],
  ["Внутренние отступы, px",[["paddingTop","Сверху",0],["paddingRight","Справа",0],["paddingBottom","Снизу",0],["paddingLeft","Слева",0]]],
  ["Размер и положение",[["width","Ширина, px",0],["height","Высота, px",0],["maxWidth","Макс. ширина, px",0],["x","Смещение вправо, px"],["y","Смещение вниз, px"],["order","Порядок в ряду",-100,100],["gap","Расстояние между элементами, px",0],["borderRadius","Скругление, px",0],["opacity","Непрозрачность",0,1,0.05]]],
];
const defaultGradient={from:"#000000",to:"#000000",angle:90,fromOpacity:0.7,toOpacity:0};
export default function LayoutEditor({frame,path,device,values,draft,update,selecting,renderText}:Props){
  const [picked,setPicked]=useState<ElementChoice[]>([]),[selector,setSelector]=useState("");
  const [actualPath,setActualPath]=useState(path);
  useEffect(()=>{setPicked([]);setSelector("");setActualPath(path);},[path]);
  useEffect(()=>{
    function receive(event:MessageEvent){
      if(event.origin!==window.location.origin||event.source!==frame.current?.contentWindow||event.data?.type!=="flyvision-layout-picked")return;
      if(!isPublicLayoutPage(event.data.pathname)||!Array.isArray(event.data.elements)||!event.data.elements.length)return;
      setActualPath(event.data.pathname);setPicked(event.data.elements);setSelector(event.data.elements[0].selector);
    }
    window.addEventListener("message",receive);return()=>window.removeEventListener("message",receive);
  },[frame]);
  useEffect(()=>{frame.current?.contentWindow?.postMessage({type:"flyvision-layout-select",enabled:selecting,selector},window.location.origin);},[frame,selecting,selector,path]);
  const selected=picked.find(item=>item.selector===selector);
  const card=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!selected?.fieldId||!card.current)return;
    card.current.scrollIntoView({block:"nearest"});
  },[selected]);
  const id=layoutId(actualPath);
  const rules=parseLayout(Object.hasOwn(draft,id)?draft[id]:values[id])??[];
  const scope=device==="phone"?"mobile":"desktop";
  const rule=rules.find(item=>item.selector===selector);
  const style=rule?.[scope]??{};
  function save(next:ElementStyle){
    const existing:LayoutRule=rule??{selector};
    const replacement={...existing,[scope]:Object.keys(next).length?next:undefined};
    const nextRules=rules.filter(item=>item.selector!==selector);
    if(replacement.desktop||replacement.mobile)nextRules.push(replacement);
    update(id,nextRules.length?JSON.stringify(nextRules):null);
  }
  function change<K extends keyof ElementStyle>(key:K,value:ElementStyle[K]){
    const next={...style};if(value===undefined)delete next[key];else next[key]=value;save(next);
  }
  function numeric(key:keyof ElementStyle,label:string,min=-2000,max=2000,step=1){
    const val=style[key];
    return <label key={key}>{label}<input type="number" placeholder="Авто" min={min} max={max} step={step} value={typeof val==="number"?val:""} onChange={event=>{const n=event.target.valueAsNumber;change(key,Number.isFinite(n)?Math.min(max,Math.max(min,n)):undefined);}}/></label>;
  }
  const gradient=typeof style.gradient==="object"?style.gradient:defaultGradient;
  return <>
    {selected?.fieldId&&<div className="picked-text" ref={card}>{renderText(selected.fieldId,selected.fullText)}</div>}
    <section className="layout-inspector">
    <h3>Оформление элементов</h3>
    <p>{selecting?"Нажмите на текст, фотографию, кнопку или блок в предпросмотре. Выберите более крупный блок из списка ниже.":"Включите выбор элемента над предпросмотром, чтобы изменить оформление."}</p>
    <div className="layout-inspector-selects">
      {!!picked.length&&<label>Выбранный элемент<select value={selector} onChange={event=>setSelector(event.target.value)}>{picked.map(item=><option key={item.selector} value={item.selector}>{item.label} {item.text&&` — ${item.text}`}</option>)}</select></label>}
      {!!rules.length&&<label>Изменённые элементы<select value={rules.some(item=>item.selector===selector)?selector:""} onChange={event=>{setSelector(event.target.value);setPicked([]);}}><option value="">Выберите элемент</option>{rules.map(item=><option key={item.selector} value={item.selector}>{item.selector}</option>)}</select></label>}
    </div>
    {!!selector&&<>
      <p>{scope==="mobile"?"Изменения для телефона. Пустое поле наследует оформление компьютера.":"Основное оформление для всех размеров экрана."}</p>
      <div className="layout-inspector-group"><label>Видимость<select value={style.hidden===true?"hide":style.hidden===false?"show":""} onChange={event=>change("hidden",event.target.value==="hide"?true:event.target.value==="show"?false:undefined)}><option value="">По умолчанию</option><option value="hide">Скрыть элемент</option><option value="show">Показать элемент</option></select></label><label>Выравнивание<select value={style.textAlign??""} onChange={event=>change("textAlign",(event.target.value||undefined) as ElementStyle["textAlign"])}><option value="">По умолчанию</option><option value="left">Слева</option><option value="center">По центру</option><option value="right">Справа</option><option value="justify">По ширине</option></select></label><label>Насыщенность шрифта<select value={style.fontWeight??""} onChange={event=>change("fontWeight",(event.target.value||undefined) as ElementStyle["fontWeight"])}><option value="">По умолчанию</option>{["300","400","500","600","700","800","900"].map(weight=><option key={weight}>{weight}</option>)}</select></label>
      {([ ["color","Цвет текста"],["backgroundColor","Цвет фона"] ] as const).map(([key,label])=><label key={key}>{label}<div className="layout-inspector-color"><input type="color" value={style[key]??"#ffffff"} onChange={event=>change(key,event.target.value)}/><button type="button" disabled={!style[key]} onClick={()=>change(key,undefined)}>Сбросить</button></div></label>)}</div>
      <details><summary>Шрифт и расположение внутри блока</summary><div className="layout-inspector-group">{([
        ["fontFamily","Шрифт",["inherit","Inter","Montserrat","Arial","Georgia"]],
        ["display","Тип блока",["block","inline-block","flex","grid"]],
        ["flexDirection","Направление",["row","row-reverse","column","column-reverse"]],
        ["alignItems","Поперечное выравнивание",["start","center","end","stretch"]],
        ["justifyContent","Распределение",["start","center","end","space-between","space-around","space-evenly"]]
      ] as const).map(([key,label,options])=><label key={key}>{label}<select value={style[key]??""} onChange={event=>change(key,(event.target.value||undefined) as ElementStyle[typeof key])}><option value="">По умолчанию</option>{options.map(option=><option key={option} value={option}>{option}</option>)}</select></label>)}</div></details>
      {numberGroups.map(([title,fields])=><details key={title} open={title==="Текст"}><summary>{title}</summary><div className="layout-inspector-group">{fields.map(args=>numeric(...args))}</div></details>)}
      <details open><summary>Градиент фона</summary><div className="layout-inspector-group"><label>Режим<select value={style.gradient===undefined?"default":style.gradient==="none"?"none":"custom"} onChange={event=>change("gradient",event.target.value==="default"?undefined:event.target.value==="none"?"none":defaultGradient)}><option value="default">По умолчанию</option><option value="none">Без градиента</option><option value="custom">Свой градиент</option></select></label>{typeof style.gradient==="object"&&<><label>Начальный цвет<input type="color" value={gradient.from} onChange={event=>change("gradient",{...gradient,from:event.target.value})}/></label><label>Конечный цвет<input type="color" value={gradient.to} onChange={event=>change("gradient",{...gradient,to:event.target.value})}/></label>{([ ["angle","Угол",360,1],["fromOpacity","Начальная непрозрачность",1,0.05],["toOpacity","Конечная непрозрачность",1,0.05] ] as const).map(([key,label,max,step])=><label key={key}>{label}<input type="number" min="0" max={max} step={step} value={gradient[key]} onChange={event=>{const n=event.target.valueAsNumber;if(Number.isFinite(n))change("gradient",{...gradient,[key]:Math.min(max,Math.max(0,n))});}}/></label>)}</>}</div></details>
      <button type="button" disabled={!rule?.[scope]} onClick={()=>save({})}>Сбросить оформление элемента</button>
    </>}
  </section></>;
}
