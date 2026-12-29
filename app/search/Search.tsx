"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MagnifyingGlass, X, CalendarBlank, MicrophoneStage, MapPin, Heart, Newspaper, ChatCircleDots, ArrowUpRight, ArrowRight } from "@phosphor-icons/react";
import { useLocale, useTranslate } from "@/components/LocaleProvider";
import { SiteText, SiteValue } from "@/components/VisualContent";
import { countryName } from "@/lib/countries";
import { publicText } from "@/lib/public-language";
import CountryFlag from "@/components/CountryFlag";

type Entry = { href:string; title:string; kind:string; code?:string; tags?:string };
const shortcuts = [
  ["/china-2027/participants", "Участники", "Participants", MicrophoneStage, "артисты состав artists"],
  ["/china-2027/calendar", "Календарь", "Calendar", CalendarBlank, "когда дата расписание время schedule date"],
  ["/venue", "Площадка", "Venue", MapPin, "где адрес ульяновск цдт как добраться location"],
  ["/vote", "Голосование", "Vote", Heart, "голосовать результаты vote results"],
  ["/news", "Новости", "News", Newspaper, "анонсы"],
  ["/contact", "Контакты", "Contact", ChatCircleDots, "помощь вопрос связь написать вк vk help"],
] as const;
const normalize = (s:string) => s.toLowerCase().replaceAll("ё","е").replace(/[^\p{L}\p{N}]+/gu," ").trim();

export default function Search({entries,initial}:{entries:Entry[];initial:string}) {
  const locale=useLocale(), t=useTranslate();
  const [query,setQuery]=useState(initial);
  useEffect(()=>{
    // App Router may restore a cached page whose server props predate live edits.
    const restore=()=>setQuery((new URLSearchParams(location.search).get("q")||"").slice(0,100));
    restore();
    window.addEventListener("popstate",restore);
    return ()=>window.removeEventListener("popstate",restore);
  },[]);
  const input=useRef<HTMLInputElement>(null);
  const results=useRef<HTMLDivElement>(null);
  const words=normalize(query).split(" ").filter(Boolean);
  const found=words.length ? entries.filter(e=>{
    const code=e.code ? [e.code,countryName(e.code,"ru"),countryName(e.code,"en")].join(" ") : "";
    const text=normalize([e.title,e.kind,publicText(e.title,"en"),publicText(e.kind,"en"),e.tags,code,
      shortcuts.find(([url])=>url===e.href)?.slice(1).filter(x=>typeof x==="string").join(" ")].join(" "));
    return words.every(w=>text.includes(w));
  }) : [];
  function change(value:string) {
    setQuery(value);
    const url=new URL(location.href);
    if(value.trim()) url.searchParams.set("q",value.trim());
    else url.searchParams.delete("q");
    if(url.href!==location.href) history.replaceState(null,"",url);
  }
  function clear(){change(""); input.current?.focus()}
  return <main className="finder">
    <div className="finder-inner" onKeyDown={event=>{
      if(event.key==="Escape"){clear();return}
      if(!["ArrowUp","ArrowDown"].includes(event.key))return;
      const links=Array.from(results.current?.querySelectorAll("a")??[]);
      const i=links.findIndex(a=>a===event.target);
      if(i<0 && event.target!==input.current)return;
      event.preventDefault();
      (links[i+(event.key==="ArrowUp"?-1:1)]??input.current)?.focus();
    }}>
      <h1><SiteText contentId="visual:text:app_search_page:czr7rn" fallback="Поиск по Flyvision"/></h1>
      <form role="search" action="/search" onSubmit={event=>{
        event.preventDefault();
        if(found.length) results.current?.querySelector("a")?.focus();
        else input.current?.focus();
      }}>
        <MagnifyingGlass size={25} aria-hidden="true"/>
        <input ref={input} id="search-query" name="q" type="search" value={query} maxLength={100}
          onChange={event=>change(event.target.value)} autoComplete="off" autoFocus
          aria-label={t("Что вы ищете?","What are you looking for?")}
          placeholder={t("Город, имя, песня","City, name, song")}/>
        {query && <button type="button" className="clear-search" onClick={clear} aria-label={t("Очистить","Clear")}><X/></button>}
        <button type="submit" className="find-submit" aria-label={t("Найти","Search")}><span><SiteText contentId="visual:text:app_search_page:a8u9f" fallback="Найти"/></span><ArrowRight size={20}/></button>
      </form>
      <p className="finder-status" role="status">{!query.trim()?t("Быстрый переход","Quick links"):found.length?t("Найдено","Results")+" · "+found.length:t("Ничего не найдено. Попробуйте другой запрос или выберите раздел.","No matches. Try another search or choose a section.")}</p>
      <div ref={results} className={found.length?"finder-results":"finder-links"}>
        {found.length ? found.map(e=><Link key={e.href} href={e.href}>
          <div><small>{publicText(e.kind,locale)}</small>
          <strong>{e.code && <><CountryFlag code={e.code}/> {countryName(e.code,locale)} · </>}<SiteValue scope="app_search_page" value={e.title}/></strong></div>
          <ArrowUpRight size={20}/></Link>) :
          shortcuts.filter(([url])=>entries.some(e=>e.href===url)).map(([url,ru,en,Icon])=>
            <Link key={url} href={url}><Icon size={24}/>{t(ru,en)}<ArrowUpRight size={18}/></Link>)}
      </div>
    </div>
  </main>;
}
