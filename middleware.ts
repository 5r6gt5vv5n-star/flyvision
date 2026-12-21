import {isBeijingSection} from "@/lib/beijing-sections";
import {NextRequest,NextResponse} from "next/server";
import {jwtVerify} from "jose";
import {visibilityKey} from "@/lib/public-pages";
import {prisma} from "@/lib/prisma";
const encode=(value:string)=>value.replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[char]??char));
export async function middleware(request:NextRequest){
 const pathname=request.nextUrl.pathname;
 if(/^\/(?:admin|backstage|maintenance|coming-soon|api\/admin|api\/backstage|_next|images|fonts|videos)(?:\/|$)/.test(pathname)||pathname==="/favicon.ico")return NextResponse.next();
 if(!process.env.DATABASE_URL)return isBeijingSection(pathname)?NextResponse.rewrite(new URL("/coming-soon",request.url)):NextResponse.next();
 const pagePath=pathname==="/api/vote"?"/vote":pathname.replace(/\/$/,"")||"/";
 const settings=await prisma.siteSetting.findMany({where:{key:{in:["site.maintenance",visibilityKey(pagePath)]}}}).catch(()=>[]);
 const state=settings.find(s=>s.key==="site.maintenance");
 const visible=settings.find(s=>s.key===visibilityKey(pagePath))?.value;
 const hidden=isBeijingSection(pagePath)?visible!==true:visible===false;
 const maintenance=typeof state?.value==="string"&&!!state.value.trim();
 if(!maintenance&&!hidden)return NextResponse.next();
 const token=request.cookies.get("flyvision_admin")?.value;
 if(token&&process.env.SESSION_SECRET){
   try{
     const {payload}=await jwtVerify(token,new TextEncoder().encode(process.env.SESSION_SECRET),{algorithms:["HS256"]});
     if(payload.sub&&await prisma.adminUser.findFirst({where:{id:payload.sub,role:"ADMIN"},select:{id:true}})&&(request.nextUrl.searchParams.get("preview")==="1"||pathname.startsWith("/api/media/")))return NextResponse.next();
   }catch{}
 }
 if(hidden&&!maintenance){
   if(pathname.startsWith("/api/"))return NextResponse.json({error:"Скоро информация появится"},{status:403,headers:{"Cache-Control":"no-store"}});
   return NextResponse.rewrite(new URL("/coming-soon",request.url),{headers:{"Cache-Control":"no-store","X-Robots-Tag":"noindex"}});
 }
 const headers={"Cache-Control":"no-store","Retry-After":"300","X-Robots-Tag":"noindex"};
 if(pathname.startsWith("/api/"))return NextResponse.json({error:"Сайт временно недоступен"},{status:503,headers});
 if(request.headers.get("rsc")==="1"||request.headers.has("next-router-state-tree"))return NextResponse.redirect(new URL("/maintenance",request.url),{status:307,headers});
 return new NextResponse(`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Технические работы · Flyvision</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#17121d;color:#f8f6fa;font:16px/1.6 system-ui,sans-serif}main{max-width:620px;padding:32px;text-align:center}img{width:210px;filter:brightness(0) invert(1)}h1{font-size:clamp(35px,8vw,64px);line-height:1.04;margin:32px 0 16px}p{color:#d8d0e4;white-space:pre-wrap;overflow-wrap:anywhere}a{display:inline-block;margin-top:16px;color:#fff;border:1px solid #d8d0e4;border-radius:20px;padding:12px 20px;text-decoration:none}</style></head><body><main><img src="/images/flyvision-header-logo.png" alt="Flyvision"><h1>Технические работы</h1><p>Извините, сайт временно недоступен.</p><p>${encode(String(state?.value ?? ""))}</p><a href="/">Обновить страницу</a></main></body></html>`,{status:503,headers:{...headers,"Content-Type":"text/html; charset=utf-8"}});
}
export const config={runtime:"nodejs",matcher:["/:path*"]};
