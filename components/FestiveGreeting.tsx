"use client";

import { Sparkle } from "@phosphor-icons/react";
import { useState, useEffect, useRef } from "react";
import { useTranslate } from "./LocaleProvider";

export default function FestiveGreeting() {
  const t = useTranslate();
  const [celebrating, setCelebrating] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => {
    timers.current.forEach(id => window.clearTimeout(id));
    timers.current = [];
  }, []);

  async function celebrate() {
    if (timers.current.length) return;
    setCelebrating(true);
    const reset = window.setTimeout(() => {
      timers.current = [];
      setCelebrating(false);
    }, 3200);
    timers.current.push(reset);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const confetti = (await import("canvas-confetti").catch(() => null))?.default;
    if (!confetti || document.hidden || !timers.current.includes(reset)) return;
    const compact = innerWidth < 600;
    function burst(x: number, y: number, colors: string[]) {
      if (document.hidden) return;
      void confetti?.({
        particleCount: compact ? 36 : 74, spread: 360, startVelocity: compact ? 19 : 26,
        gravity: .62, decay: .94, origin: { x, y }, ticks: 110, zIndex: 202,
        shapes: ["circle", "star"], scalar: compact ? .72 : .94, colors,
        disableForReducedMotion: true
      });
    }
    burst(.23, .28, ["#ffdb85", "#fff7dc", "#ff96ab"]);
    timers.current.push(
      window.setTimeout(() => burst(.77, .25, ["#bdadff", "#93dcff", "#fff7dc"]), 200),
      window.setTimeout(() => burst(.5, .34, ["#ffdb85", "#fff7dc", "#ffb971"]), 480)
    );
  }

  return <button className="fv-winter-greeting" type="button" onClick={celebrate} aria-disabled={celebrating}>
    <Sparkle weight="fill" size={20} aria-hidden="true"/>
    <span aria-live="polite">{celebrating ? t("Счастья в 2027!", "Cheers to 2027!") : t("С Новым годом!", "Happy New Year!")}</span>
    <small className="fireworks-hint">{t("Запустить салют", "Play fireworks")}</small>
    <small className="fireworks-team">{t("Команда Flyvision", "The Flyvision Team")}</small>
  </button>;
}
