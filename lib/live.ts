import { prisma } from "@/lib/prisma";
import { guestKey, isKnownGuest, rosterKey, rosterSchema, type VotePerson } from "@/lib/vote-results";

export async function activeVoting() {
  if (!process.env.DATABASE_URL) return null;
  try {
    const voting=await prisma.voting.findFirst({
      where:{state:{in:["OPEN","CLOSED","RESULTS"]},event:{status:"LIVE",published:true,deletedAt:null}},
      include:{event:{include:{participants:{where:{visible:true,deletedAt:null},orderBy:[{sortOrder:"asc"},{id:"asc"}]}}}},
      orderBy:{opensAt:"desc"},
    });
    if(!voting)return null;
    const saved=await prisma.siteSetting.findUnique({where:{key:rosterKey(voting.id)}});
    const parsed=rosterSchema.safeParse(saved?.value);
    const guests=await prisma.siteSetting.findMany({where:{key:{in:voting.event.participants.map(p=>guestKey(p.id))}}});
    const excluded=new Set(guests.filter(g=>g.value===true).map(g=>g.key));
    const eligible:VotePerson[]=parsed.success?parsed.data.filter(p=>!excluded.has(guestKey(p.id))&&!isKnownGuest(p.name,voting.event.slug)).map(p=>({...p,photoUrl:voting.event.participants.find(current=>current.id===p.id)?.photoUrl??p.photoUrl})):voting.event.participants.filter(p=>!excluded.has(guestKey(p.id))&&!isKnownGuest(p.name,voting.event.slug)).map(p=>({id:p.id,name:p.name,song:p.song,countryCode:p.countryCode,photoUrl:p.photoUrl}));
    return {...voting,event:{...voting.event,participants:eligible}};
  } catch {return null;}
}
