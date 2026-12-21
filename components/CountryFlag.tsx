import { SiteImage } from "./VisualContent";
const files: Record<string,string> = { RU:"ru.png", BY:"by.svg", NO:"no.png", CN:"cn.png", GE:"ge.png", ES:"es.webp", FR:"fr.webp", US:"us.png", GR:"gr.png" };
export function countryCodeFromFlag(value:string){
  const points=Array.from(value.trim(),c=>c.codePointAt(0)!);
  return points.length===2&&points.every(p=>p>=127462&&p<=127487)?String.fromCharCode(...points.map(p=>p-127397)):value.trim().toUpperCase();
}
export default function CountryFlag({code,className=""}:{code:string;className?:string}){
  const country=countryCodeFromFlag(code);
  if(!/^[A-Z]{2}$/.test(country))return null;
  const src=files[country]?`/images/flags/${files[country]}`:`https://flagcdn.com/w80/${country.toLowerCase()}.png`;
  return <SiteImage className={`group-tile-flag country-flag ${className}`} src={src} alt={country} loading="lazy"/>;
}
