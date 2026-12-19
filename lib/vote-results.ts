import { z } from "zod";

export const guestKey = (participantId:string) => "private:guest:"+participantId;
export const resultKey = (votingId:string) => "private:vote-results:"+votingId;
export const adjustmentKey = (votingId:string) => "private:vote-adjustments:"+votingId;
export const adjustmentSchema = z.record(z.number().int());
export const rosterKey = (votingId:string) => "private:vote-roster:"+votingId;
export const votePersonSchema = z.object({ id:z.string(),name:z.string(),song:z.string(),countryCode:z.string(),photoUrl:z.string().nullable() });
export const rosterSchema = z.array(votePersonSchema);
export const resultSchema = z.object({
  version:z.number().int().positive(),
  rows:z.array(votePersonSchema.extend({count:z.number().int().nonnegative()})),
  winnerId:z.string().nullable(),
  juryReason:z.string().nullable(),
});
export type VotePerson=z.infer<typeof votePersonSchema>;
export type VoteResult=z.infer<typeof resultSchema>;
export function isKnownGuest(name:string,eventSlug:string) {
  return eventSlug==="china-2027" && /(?:\b(?:lady\s+gaga|ariana\s+grande)\b|леди\s+гага|ариан[аы]\s+гранде)/i.test(name);
}
export function flagForCountry(code:string) {
  return /^[A-Z]{2}$/.test(code.toUpperCase()) ? String.fromCodePoint(...Array.from(code.toUpperCase(),c=>127397+c.charCodeAt(0))) : code;
}
export function tiedLeaders(result:VoteResult) {
  const max=Math.max(0,...result.rows.map(row=>row.count));
  return max===0?result.rows:result.rows.filter(row=>row.count===max);
}
export function makeResult(roster:VotePerson[],counts:Record<string,number>,version=1):VoteResult {
  const rows=roster.map(person=>({...person,count:counts[person.id]??0}));
  const result={version,rows,winnerId:null,juryReason:null} as VoteResult;
  const leaders=tiedLeaders(result);
  if(leaders.length===1 && leaders[0].count>0) result.winnerId=leaders[0].id;
  return result;
}
