
import { SiteText, SiteValue } from "@/components/VisualContent";
import { getVoteDesign } from "@/lib/vote-design";
import { activeVoting, voteRevision } from "@/lib/live";
import { prisma } from "@/lib/prisma";
import VoteBackdrop from "./VoteBackdrop";
import {localImagePath} from "@/lib/site-content";
import { winnerBackgroundKey, makeResult, resultKey, resultSchema } from "@/lib/vote-results";
import VoteAppearance from "./VoteAppearance";
import VoteClient from "./VoteClient";
import RefreshStatus from "./RefreshStatus";
import CountdownResults from "./CountdownResults";
import ResultReveal from "./ResultReveal";
import "./vote.css";

export const dynamic = "force-dynamic";
export default async function VotePage(){
  const [voting, design]=await Promise.all([activeVoting(),getVoteDesign()]);
  const remaining=voting?.resultsPublishedAt?voting.resultsPublishedAt.getTime()-Date.now():null;
  let result=null;
  if(voting?.state==="RESULTS"&&remaining!==null&&remaining<=0){
    const snapshot=await prisma.siteSetting.findUnique({where:{key:resultKey(voting.id)}});
    const parsed=resultSchema.safeParse(snapshot?.value);
    if(parsed.success){
      const rows=parsed.data.rows.filter(p=>voting.event.participants.some(current=>current.id===p.id)).map(p=>({...p,photoUrl:voting.event.participants.find(current=>current.id===p.id)?.photoUrl??p.photoUrl}));
      result=rows.length===parsed.data.rows.length?{...parsed.data,rows}:makeResult(rows,Object.fromEntries(rows.map(p=>[p.id,p.count])),parsed.data.version);
    }
    else {
      const counts=await prisma.vote.groupBy({by:["participantId"],where:{votingId:voting.id,confirmedAt:{not:null}},_count:{_all:true}});
      result=makeResult(voting.event.participants,Object.fromEntries(counts.map(c=>[c.participantId,c._count._all])));
    }
  }
  const background=result?.winnerId?await prisma.siteSetting.findUnique({where:{key:winnerBackgroundKey(result.winnerId)}}):null;
  const winnerPhoto=typeof background?.value==="string"?localImagePath(background.value,""):"";
  return <VoteAppearance className={`vote-screen${voting?.event.slug==="china-2027"?" fv-edition-china":""}`} data-background={design.background} data-accent={design.accent} data-layout={design.layout} data-title-size={design.titleSize}>
    <VoteBackdrop stage={voting?.state==="OPEN"||voting?.state==="RESULTS"?"live":"waiting"}/>
    <div className="vote-inner"><RefreshStatus revision={voteRevision(voting,result?.version)}/><header className="vote-heading"><h1><SiteText contentId="visual:text:app_vote_page:92rwmq" fallback={"Голосование"}/></h1>{voting && <p>{voting.event.city} · {voting.event.year}</p>}</header>
    {voting?.state==="OPEN"?<VoteClient key={voting.id} id={voting.id} people={voting.event.participants}/>:voting?.state==="RESULTS"&&remaining!==null&&remaining>0?<CountdownResults remainingMs={remaining}/>:result&&voting?<ResultReveal key={`${voting.id}:${result.version}`} id={voting.id} result={result} winnerPhoto={winnerPhoto}/>:<section className="vote-waiting"><h2><SiteValue scope="app_vote_page" value={voting?.state==="CLOSED"?"Голосование завершено":"Голосование сейчас недоступно"}/></h2><p><SiteText contentId="visual:text:app_vote_page:1gc3nye" fallback={"Следите за объявлением результатов."}/></p></section>}
    </div>
  </VoteAppearance>;
}
