"use client";
import type { CSSProperties, ReactNode } from "react";
import { useVisualContent } from "@/components/VisualContent";
export default function VoteAppearance({children,className,...attributes}:{children:ReactNode;className:string;"data-background":string;"data-accent":string;"data-layout":string;"data-title-size":string}){
  const content=useVisualContent();
  const colors:Record<string,string>={};
  for(const name of ["card","border","button","buttonText","dialog","results","countdown","muted"]){
    const hex=content[`visual:color:vote:${name}`];
    if(hex&&/^#[a-f0-9]{6}$/i.test(hex))colors[`--vote-${name}`]=hex;
  }
  return <main className={className} {...attributes} style={colors as CSSProperties}>{children}</main>;
}
