import { throttle } from "@/lib/access-control";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { localized } from "@/lib/site-content";
import { readFile } from "node:fs/promises";
import path from "node:path";
const XML=(value:string)=>value.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]??c));
export async function GET(){
  const limited = await throttle("ticket");
  if (limited) return limited;
  const event=await prisma.event.findFirst({where:{slug:"china-2027",published:true,deletedAt:null,status:{not:"PAST"}}}).catch(()=>null);
  const enabled=await prisma.siteSetting.findUnique({where:{key:"ticket.china-2027.enabled"}}).catch(()=>null);
  if(!event||enabled?.value!==true||!event.startsAt||!event.venue)return new NextResponse("Билет недоступен",{status:404});
  const title=XML(localized(event.titleI18n)||"Flyvision China");
  const place=XML(event.venue);
  const date=XML(event.startsAt.toLocaleDateString("ru-RU",{timeZone:"Europe/Samara"}));
  const logo=await readFile(path.join(process.cwd(),"public/images/china-2027-logo.png")).then(bytes=>"data:image/png;base64,"+bytes.toString("base64")).catch(()=>null);
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="490" viewBox="0 0 1200 490"><rect width="1200" height="490" rx="35" fill="#961e23"/><path d="M820 0H1200V490H820Z" fill="#76141a"/><path d="M820 0V490" stroke="#f6c769" stroke-dasharray="14 14" stroke-width="2"/><g fill="#fbe8b6" font-family="Arial,sans-serif"><text x="54" y="58" font-size="18" letter-spacing="3">FLYVISION SONG CONTEST</text>${logo?`<image href="${logo}" x="54" y="75" width="330" height="130" preserveAspectRatio="xMinYMid meet"/>`:""}<text x="54" y="250" font-size="52" font-weight="bold">${title}</text><text x="54" y="304" font-size="27">${date}</text><text x="54" y="347" font-size="26">${place}</text><text x="54" y="432" font-size="18">СУВЕНИРНЫЙ БИЛЕТ · ПАМЯТНОЕ ИЗОБРАЖЕНИЕ</text><text x="860" y="68" font-size="20" font-weight="bold">BEIJING 2027</text><text x="860" y="390" font-size="16">Декоративный код</text><text x="860" y="420" font-size="16">Не документ для входа</text></g><g transform="translate(890 120)" fill="#fbe8b6"><path d="M0 0h60v60H0zM120 0h60v60h-60zM0 120h60v60H0zM75 15h15v15H75zM75 60h30v15H75zM120 75h45v15h-45zM15 75h30v15H15zM75 105h15v75H75zM105 105h30v15h-30zM150 105h30v45h-30zM120 150h30v30h-30zM165 165h15v15h-15z"/><path d="M10 10h40v40H10zM130 10h40v40h-40zM10 130h40v40H10z" fill="#76141a"/><path d="M20 20h20v20H20zM140 20h20v20h-20zM20 140h20v20H20z"/></g></svg>`;
  return new NextResponse(svg,{headers:{"Content-Type":"image/svg+xml; charset=utf-8","Cache-Control":"no-store","Content-Disposition":"attachment; filename=Flyvision-China-2027-ticket.svg","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; img-src data:"}});
}
