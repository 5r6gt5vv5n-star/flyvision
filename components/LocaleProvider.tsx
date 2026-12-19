"use client";
import { createContext,useContext } from "react";
type Locale="ru"|"en";
const LocaleContext=createContext<Locale>("ru");
export function LocaleProvider({locale,children}:{locale:Locale;children:React.ReactNode}){return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;}
export const useLocale=()=>useContext(LocaleContext);
export function useTranslate(){const locale=useLocale();return (ru:string,en:string)=>locale==="en"?en:ru;}
export function LanguageSwitch(){
 const locale=useLocale();
 function choose(next:Locale){if(locale===next)return;document.cookie="flyvision-language="+next+"; path=/; max-age=31536000; SameSite=Lax";window.location.reload();}
 return <div className="fv-language-switch" aria-label="Language"><button type="button" aria-pressed={locale==="ru"} onClick={()=>choose("ru")}>RU</button><button type="button" aria-pressed={locale==="en"} onClick={()=>choose("en")}>EN</button></div>;
}
