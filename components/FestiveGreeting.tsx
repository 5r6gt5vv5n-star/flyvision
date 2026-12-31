"use client";
import { Sparkle } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslate } from "./LocaleProvider";
import { animate } from "./winterArt";

const seen = new Set<string>();
const cutoff = () => new Date(2027, 0, 4).getTime();
function claim(id: string, mark = true) {
  const key = "flyvision:winter:2027:" + id;
  if (seen.has(key)) return false;
  if (mark) seen.add(key);
  for (const storage of ["localStorage", "sessionStorage"] as const) {
    try {
      if (window[storage].getItem(key)) return false;
      if (mark) window[storage].setItem(key, "1");
      return true;
    } catch {}
  }
  return true;
}
function clock(ms: number) {
  const n = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
    .map((i) => String(i).padStart(2, "0"))
    .join(":");
}
export default function FestiveGreeting() {
  const t = useTranslate();
  const [remaining, setRemaining] = useState(0);
  const [scene, setScene] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    song = useRef<HTMLAudioElement>(null);
  const muted = useRef(false);
  // The countdown holds a temporary Web Lock. Only the greeting or an
  // explicit dismissal is permanent, so a reload before midnight can resume.
  const release = useRef<(() => void) | null>(null);
  function finishCountdown(mark: boolean) {
    if (!release.current) return;
    if (mark) claim("greeting");
    release.current();
    release.current = null;
  }
  function play(offset = 0) {
    const audio = song.current;
    if (!audio || muted.current) return;
    audio.currentTime = offset;
    void audio.play().catch(() => {});
  }
  function close() {
    finishCountdown(true);
    song.current?.pause();
    setScene(null);
  }
  function sound() {
    const audio = song.current;
    if (!audio) return;
    muted.current = !audio.paused;
    if (muted.current) audio.pause();
    else
      play(
        scene === null
          ? 0
          : Math.min(5, Math.max(0, 5 + (Date.now() - scene) / 1000)),
      );
  }
  useEffect(() => {
    let stopped = false,
      requesting = false,
      entryChecked = false,
      done = false;
    let timer: number;
    function tick() {
      if (stopped) return;
      const now = Date.now(),
        target = new Date(2027, 0, 1).getTime(),
        end = cutoff();
      const left = target - now;
      setRemaining(Math.max(0, left));
      if (now >= end) {
        finishCountdown(false);
        return;
      }
      if (release.current) {
        if (document.hidden || left > 5000) {
          finishCountdown(false);
          done = false;
          close();
        } else if (left <= 0) {
          finishCountdown(true);
        }
      }
      if (!document.hidden && !requesting && !done) {
        const show = left <= 5000;
        if (show || !entryChecked) {
          requesting = true;
          const run = () => {
            requesting = false;
            if (stopped || document.hidden) return;
            if (show) {
              const start = Date.now();
              const counting = start < target;
              done = true;
              if (!claim("greeting", !counting)) return;
              setRemaining(Math.max(0, target - start));
              setScene(Math.max(start, target));
              play(Math.min(5, Math.max(0, 5 + (start - target) / 1000)));
              if (counting) {
                return new Promise<void>((resolve) => {
                  release.current = resolve;
                });
              }
            } else {
              entryChecked = true;
              if (left > 15000 && claim("arrival")) {
                play();
                if (matchMedia("(prefers-reduced-motion: reduce)").matches)
                  return;
                void import("canvas-confetti")
                  .then(({ default: burst }) => {
                    if (stopped || document.hidden) return;
                    for (const x of [0.2, 0.8])
                      void burst({
                        origin: { x, y: 0.28 },
                        spread: 360,
                        particleCount: 72,
                        colors: ["#ffdb85", "#ff96ab", "#bdadff", "#93dcff"],
                        ticks: 110,
                        zIndex: 202,
                        disableForReducedMotion: true,
                      });
                  })
                  .catch(() => {});
              }
            }
          };
          if (navigator.locks)
            void navigator.locks.request("flyvision-2027", run).catch(run);
          else run();
        }
      }
      if (left > 0 || !done)
        timer = window.setTimeout(
          tick,
          left > 0 ? Math.min(1000, (left % 1000 || 1000) + 5) : 1000,
        );
    }
    function wake() {
      clearTimeout(timer);
      tick();
    }
    timer = window.setTimeout(tick, 0);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("pageshow", wake);
    return () => {
      stopped = true;
      finishCountdown(false);
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("pageshow", wake);
    };
  }, []);
  useEffect(() => {
    if (scene === null || !dialog.current || !canvas.current) return;
    const box = dialog.current;
    box.showModal();
    const dispose = animate(canvas.current, true, scene);
    const now = Date.now();
    const duration = Math.max(0, scene - now) + 10000;
    const untilCutoff = cutoff() - now;
    const timeout = window.setTimeout(
      close,
      untilCutoff > 0 ? Math.min(duration, untilCutoff) : duration,
    );
    return () => {
      clearTimeout(timeout);
      dispose();
      box.close();
    };
  }, [scene]);
  const title =
    remaining > 0
      ? t("До Нового года", "New Year in")
      : t("С Новым годом!", "Happy New Year!");
  const soundLabel = playing
    ? t("Без звука", "Mute")
    : t("Включить звук", "Play sound");
  return (
    <>
      <audio
        ref={song}
        src="/winter2027/show.mp3"
        preload="metadata"
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
      <button
        className="fv-winter-greeting"
        title={
          remaining > 0 ? soundLabel : t("Запустить салют", "Play fireworks")
        }
        type="button"
        onClick={() => {
          if (remaining > 0) {
            sound();
            return;
          }
          setScene(Date.now());
          muted.current = false;
          play(5);
        }}
      >
        <Sparkle weight="fill" size={20} aria-hidden="true" />
        <span>{title}</span>
        <small className="fv-clock">
          {remaining > 0
            ? (playing ? "Ⅱ " : "♫ ") + clock(remaining)
            : t("Запустить салют", "Play fireworks")}
        </small>
      </button>
      {scene !== null &&
        createPortal(
          <dialog
            className="ny27"
            ref={dialog}
            onCancel={close}
            aria-label={title}
          >
            <canvas ref={canvas} aria-hidden="true" />
            <div className="ny27-center">
              <img src="/winter2027/logo.webp" alt="Flyvision Song Contest" />
              {remaining > 0 ? (
                <div>
                  <b>{title}</b>
                  <time>{clock(remaining)}</time>
                </div>
              ) : (
                <div className="ny27-reveal">
                  <h2>{title}</h2>
                  <strong>2027</strong>
                  <p>
                    {t(
                      "Пусть в новом году твой голос услышат!",
                      "May your voice be heard in the new year!",
                    )}
                  </p>
                  <div className="ny27-team">
                    {t("Команда Flyvision", "The Flyvision Team")}
                  </div>
                </div>
              )}
            </div>
            <div className="ny27-controls">
              <button type="button" onClick={sound}>
                {soundLabel}
              </button>
              <button type="button" onClick={close}>
                {t("На сайт", "Continue")} →
              </button>
            </div>
          </dialog>,
          document.body,
        )}
    </>
  );
}
