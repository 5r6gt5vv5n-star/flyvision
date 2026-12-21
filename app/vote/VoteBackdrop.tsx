import Image from "next/image";

export default function VoteBackdrop({stage,photo}:{stage:"waiting"|"live"|"winner";photo?:string}){
  const artwork={waiting:"china-bg-1",live:"china-bg-2",winner:"china-bg-3"};
  return <div className={`vote-art vote-art--${stage}`} aria-hidden="true">
    <Image src={`/images/${artwork[stage]}.jpg`} alt="" fill sizes="100vw" priority/>
    {photo && <img src={photo} alt=""/>}
  </div>;
}
