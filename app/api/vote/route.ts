import { throttle } from "@/lib/access-control";
import { sameOrigin } from "@/lib/request-security";
import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { guestKey, isKnownGuest, rosterKey, rosterSchema } from "@/lib/vote-results";
import { z } from "zod";

const params=z.object({participantId:z.string().min(1).max(100),votingId:z.string().min(1).max(100)});
const tokenPattern=/^[a-f0-9]{64}$/;
function reply(body:object,status=200){return NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});}
export async function POST(request:NextRequest) {
  if(!process.env.DATABASE_URL)return reply({error:"Недоступно"},503);
  if(!sameOrigin(request))return reply({error:"Недопустимый запрос"},403);
  const busy = await throttle("audience");
  if (busy) return busy;
  if (Number(request.headers.get("content-length")) > 8192) return reply({error:"Проверьте выбор"},413);
  const parsed=params.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return reply({error:"Проверьте выбор"},400);
  const {participantId,votingId}=parsed.data;
  const token=request.cookies.get("fv-voter")?.value;
  if(!token||!tokenPattern.test(token))return reply({error:"Обновите страницу"},400);
  const hash=createHash("sha256").update(token).digest("hex");
  const limited = await throttle("vote", hash);
  if (limited) return limited;
  try{
    await prisma.$transaction(async tx=>{
      await tx.$queryRaw`SELECT id FROM "Voting" WHERE id = ${votingId} FOR UPDATE`;
      const existing=await tx.vote.findUnique({where:{votingId_emailHash:{votingId,emailHash:hash}}});
      if(existing?.confirmedAt){if(existing.participantId!==participantId)throw new Error("already");return;}
      const voting=await tx.voting.findUnique({where:{id:votingId},include:{event:true}});
      if(!voting||voting.state!=="OPEN"||voting.event.status!=="LIVE"||!voting.event.published||voting.event.deletedAt)throw new Error("closed");
      const participant=await tx.participant.findFirst({where:{id:participantId,eventId:voting.eventId}});
      const saved=await tx.siteSetting.findUnique({where:{key:rosterKey(votingId)}});
      const roster=rosterSchema.safeParse(saved?.value);
      const guest=await tx.siteSetting.findUnique({where:{key:guestKey(participantId)}});
      if(!participant||participant.deletedAt||!participant.visible||isKnownGuest(participant.name,voting.event.slug,guest?.value)||(roster.success&&!roster.data.some(p=>p.id===participantId)))throw new Error("invalid");
      await tx.vote.upsert({where:{votingId_emailHash:{votingId,emailHash:hash}},create:{votingId,participantId,emailHash:hash,tokenHash:hash,confirmedAt:new Date()},update:{participantId,tokenHash:hash,confirmedAt:new Date()}});
    });
    return reply({ok:true});
  }catch(error){return reply({error:error instanceof Error&&error.message==="already"?"Ваш голос уже принят.":"Голосование закрыто или выбор недоступен"},409);}
}
export async function GET(request:NextRequest){
  if(request.nextUrl.searchParams.has("notice")){
    const current=await prisma.voting.findFirst({
      where:{state:{in:["OPEN","CLOSED","RESULTS"]},event:{status:"LIVE",published:true,deletedAt:null}},
      orderBy:{opensAt:"desc"},select:{state:true}
    });
    return reply({open:current?.state==="OPEN"});
  }
  const token=request.cookies.get("fv-voter")?.value;
  const votingId=request.nextUrl.searchParams.get("voting");
  let voted=false;
  if(token&&tokenPattern.test(token)&&votingId&&votingId.length<=100&&process.env.DATABASE_URL){
    const hash=createHash("sha256").update(token).digest("hex");
    voted=!!await prisma.vote.findUnique({where:{votingId_emailHash:{votingId,emailHash:hash}},select:{confirmedAt:true}}).then(v=>v?.confirmedAt).catch(()=>null);
  }
  const response=reply({ok:true,voted});
  if(!token||!tokenPattern.test(token))response.cookies.set("fv-voter",randomBytes(32).toString("hex"),{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",path:"/",maxAge:31536000});
  return response;
}
