"use client";

import LinkArrow from "@/components/LinkArrow";
import {useVisualContent} from "@/components/VisualContent";

export default function ContactEmail(){
  const email=useVisualContent()["visual:text:contact.email"]?.trim();
  if(!email||!/^[-A-Za-z0-9._%+]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email))return null;
  return <a className="contact-link contact-email" href={`mailto:${email}`}>{email} <span aria-hidden="true"><LinkArrow/></span></a>;
}
