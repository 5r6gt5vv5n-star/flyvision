"use client";
import {publicText} from "@/lib/public-language";
import {useLocale} from "@/components/LocaleProvider";


import { useRef, type ReactNode } from "react";

export default function HorizontalCarousel({ children, label }: { children: ReactNode; label: string }) {
  const uiLocale=useLocale();

  const row = useRef<HTMLDivElement>(null);
  function move(direction: number) {
    const width = row.current?.clientWidth || 320;
    row.current?.scrollBy({ left: direction * Math.min(width * .85, 460), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  return <div className="fv-carousel" role="region" aria-label={label}>
    <div className="fv-carousel-controls"><button type="button" aria-label={publicText("Предыдущие новости",uiLocale)} onClick={() => move(-1)}>←</button><button type="button" aria-label={publicText("Следующие новости",uiLocale)} onClick={() => move(1)}>→</button></div>
    <div className="fv-news-row" ref={row}>{children}</div>
  </div>;
}
