
import { SiteText, SiteValue } from "@/components/VisualContent";
import { activeVoting } from "@/lib/live";
import { prisma } from "@/lib/prisma";
import { makeResult, resultKey, resultSchema } from "@/lib/vote-results";
import VoteClient from "./VoteClient";
import RefreshStatus from "./RefreshStatus";
import CountdownResults from "./CountdownResults";
import ResultReveal from "./ResultReveal";
import "./vote.css";

export const dynamic = "force-dynamic";
export default async function VotePage(){
  const voting=await activeVoting();
  const remaining=voting?.resultsPublishedAt?voting.resultsPublishedAt.getTime()-Date.now():null;
  let result=null;
  if(voting?.state==="RESULTS"&&remaining!==null&&remaining<=0){
    const snapshot=await prisma.siteSetting.findUnique({where:{key:resultKey(voting.id)}});
    const parsed=resultSchema.safeParse(snapshot?.value);
    if(parsed.success)result={...parsed.data,rows:parsed.data.rows.map(p=>({...p,photoUrl:voting.event.participants.find(current=>current.id===p.id)?.photoUrl??p.photoUrl}))};
    else {
      const counts=await prisma.vote.groupBy({by:["participantId"],where:{votingId:voting.id,confirmedAt:{not:null}},_count:{_all:true}});
      result=makeResult(voting.event.participants,Object.fromEntries(counts.map(c=>[c.participantId,c._count._all])));
    }
  }
  return <main className={`fv-media-page fv-container vote-page${voting?.event.slug==="china-2027"?" fv-edition-china":""}`}>
    <RefreshStatus/><h1><SiteText contentId="visual:text:app_vote_page:92rwmq" fallback={"Голосование"}/></h1>
    {voting?.state==="OPEN"?<VoteClient key={voting.id} id={voting.id} people={voting.event.participants}/>:voting?.state==="RESULTS"&&remaining!==null&&remaining>0?<CountdownResults remainingMs={remaining}/>:result&&voting?<ResultReveal key={`${voting.id}:${result.version}`} id={voting.id} result={result}/>:<section className="vote-waiting"><h2><SiteValue scope="app_vote_page" value={voting?.state==="CLOSED"?"Голосование завершено":"Голосование сейчас недоступно"}/></h2><p><SiteText contentId="visual:text:app_vote_page:1gc3nye" fallback={"Следите за объявлением результатов."}/></p></section>}
  </main>;
}
