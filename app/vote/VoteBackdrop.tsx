import { photoSources } from "@/lib/photos";

export default function VoteBackdrop({stage,photo}:{stage:"waiting"|"live"|"winner";photo?:string}){
  const artwork={waiting:"china-bg-1",live:"china-bg-2",winner:"china-bg-3"};
  const backdrop = `/images/${artwork[stage]}.jpg`;
  return <div className={`vote-art vote-art--${stage}`} aria-hidden="true">
    <img {...(photoSources(backdrop, "100vw") ?? {src: backdrop})} alt="" fetchPriority="high"/>
    {photo && <img {...(photoSources(photo, "100vw") ?? {src: photo})} alt=""/>}
  </div>;
}
