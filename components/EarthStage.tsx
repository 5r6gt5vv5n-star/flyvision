"use client";
import { useEffect, useRef, useState } from "react";
import {
  arc,
  geometry,
  surface,
  clamp,
  home,
  wrap,
  type Camera,
} from "./earth";
import type { Atlas, GlobeStop } from "@/lib/atlas";

import { gpuSurface } from "./earth-gpu";
import { useTranslate } from "./LocaleProvider";

export default function EarthStage({
  atlas,
  selected,
  choose,
  reset,
  name,
}: {
  atlas: Atlas;

  selected?: GlobeStop;
  choose: (p: GlobeStop) => void;
  reset: () => void;
  name: (p: GlobeStop) => string;
}) {
  const t = useTranslate(),
    stage = useRef<HTMLDivElement>(null),
    earth = useRef<HTMLCanvasElement>(null),
    overlay = useRef<HTMLCanvasElement>(null);
  const start = () => {
    const v = home(atlas.scope);
    if (atlas.scope === "guests") {
      v.lon = -18;
      v.lat = 64;
    }
    return v;
  };
  const cam = useRef(start()),
    target = useRef<Camera | null>(null),
    pins = useRef<(HTMLButtonElement | null)[]>([]);
  const [paused, setPaused] = useState(false),
    [status, setStatus] = useState("loading");
  const pointers = useRef(new Map<number, [number, number]>()),
    invalidate = useRef(() => {});
  const gpu = useRef<HTMLCanvasElement>(null);
  const state = useRef({ paused, selected });
  useEffect(() => {
    state.current = { paused, selected };
    invalidate.current();
  }, [paused, selected]);
  const reduced = useRef(false);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      reduced.current = media.matches;
      if (media.matches) setPaused(true);
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    const el = stage.current!,
      canvas = earth.current!,
      ctx = canvas.getContext("2d")!,
      ink = overlay.current!.getContext("2d")!;
    const light =
      (navigator.hardwareConcurrency <= 4 ||
        (navigator as Navigator & { connection?: { saveData: boolean } })
          .connection?.saveData) ??
      false;
    const screen = gpu.current!;
    let renderer: Awaited<ReturnType<typeof gpuSurface>> | undefined;
    let active = false,
      disposed = false,
      loading = false,
      paint: Awaited<ReturnType<typeof surface>> | undefined;
    let frame = 0,
      last = 0,
      dirty = true,
      W = 0,
      H = 0;
    const base = atlas.points.find((p) => p.id === "venue");
    const journey = atlas.scope === "journey";
    const lines =
      journey && atlas.routes
        ? atlas.points.flatMap((p, i) => {
            const b = atlas.points[i + 1];
            return b && p !== b && (p.lat !== b.lat || p.lon !== b.lon)
              ? [{ p, b, path: arc(p, b) }]
              : [];
          })
        : [];
    function resize() {
      W = el.clientWidth;
      H = el.clientHeight;
      if (!W || !H) return;
      const ratio = Math.min(2, window.devicePixelRatio, 1800 / Math.max(W, H));
      const output = paint ? canvas : screen;
      const scale = paint
        ? Math.min(ratio, (light ? 640 : 960) / Math.max(W, H))
        : ratio;
      const w = Math.round(W * scale),
        h = Math.round(H * scale);
      if (output.width !== w || output.height !== h) {
        output.width = w;
        output.height = h;
      }
      if (lines.length) {
        ink.canvas.width = Math.round(W * ratio);
        ink.canvas.height = Math.round(H * ratio);
        ink.setTransform(ratio, 0, 0, ratio, 0, 0);
      }
      dirty = true;
    }
    function draw(now: number) {
      if (!active || disposed) return;
      frame = requestAnimationFrame(draw);
      if (!W || !H || (!paint && !renderer)) return;
      const { paused, selected } = state.current;
      if (!dirty && !target.current && (paused || selected || !atlas.speed))
        return;
      if (now - last < (renderer ? 15 : 32)) return;
      const dt = Math.min(80, now - last);
      last = now;
      const c = cam.current,
        d = target.current;
      if (d) {
        const f = reduced.current ? 1 : 1 - Math.exp(-dt / 190);
        c.lon += wrap(d.lon - c.lon) * f;
        c.lat += (d.lat - c.lat) * f;
        c.zoom += (d.zoom - c.zoom) * f;
        if (
          Math.abs(wrap(d.lon - c.lon)) +
            Math.abs(d.lat - c.lat) +
            Math.abs(d.zoom - c.zoom) <
          0.012
        ) {
          cam.current = { ...d };
          target.current = null;
        }
        dirty = true;
      } else if (
        !paused &&
        !selected &&
        !pointers.current.size &&
        atlas.speed
      ) {
        c.lon = wrap(c.lon + (dt * atlas.speed) / 1000);
        dirty = true;
      }
      if (!dirty) return;
      dirty = false;
      renderer?.draw(c);
      paint?.(ctx, c);
      const project = geometry(c, W, H);
      if (lines.length) {
        ink.clearRect(0, 0, W, H);
        ink.save();
        ink.lineCap = "round";
        ink.lineJoin = "round";
        for (const { p, b, path } of lines) {
          const color = p.color || atlas.color;
          const hot = !selected || selected === p || selected === b;
          const trail = path.map((step) => project(step, step.h));
          let prev: number | undefined;
          ink.beginPath();
          for (const [x, y, z] of trail) {
            if (z <= 0) {
              prev = undefined;
              continue;
            }
            if (prev === undefined) ink.moveTo(x, y);
            else ink.lineTo(x, y);
            prev = x;
          }
          // A dark edge keeps the path readable over snow and sunlit clouds.
          ink.globalAlpha = hot ? 0.68 : 0.25;
          ink.lineWidth = 4;
          ink.strokeStyle = "#071932";
          ink.stroke();
          ink.globalAlpha = hot ? 1 : 0.45;
          ink.strokeStyle = color;
          ink.lineWidth = 2;
          ink.shadowColor = color;
          ink.shadowBlur = 6;
          ink.stroke();
          ink.shadowBlur = 0;
          if (!paused && !selected && !reduced.current && atlas.speed) {
            const progress = (now % 6200) / 5400;
            if (progress < 1) {
              const index = progress * (trail.length - 1),
                k = Math.floor(index),
                t = index - k;
              const [x, y, z] = trail[k],
                [nx, ny, nz] = trail[k + 1];
              if (z > 0 && nz > 0) {
                ink.beginPath();
                ink.arc(
                  x + (nx - x) * t,
                  y + (ny - y) * t,
                  2.7,
                  0,
                  Math.PI * 2,
                );
                ink.fillStyle = "#fff";
                ink.shadowBlur = 10;
                ink.fill();
                ink.shadowBlur = 0;
              }
            }
          }
        }
        ink.restore();
      }
      const occupied: number[][] = [];
      const order = atlas.points
        .map((p, i) => ({ p, i }))
        .sort(
          (a, b) =>
            Number(b.p === selected) * 2 +
            Number(b.p === base) -
            Number(a.p === selected) * 2 -
            Number(a.p === base),
        );
      for (const { p, i } of order) {
        const pin = pins.current[i];
        if (!pin) continue;
        const [x, y, z] = project(p);
        pin.hidden = z < 0.015 || x < 0 || y < 0 || x > W || y > H;
        if (pin.hidden) continue;
        let a = x,
          b = y;
        if (!journey) {
          // Spread only overlapping dots. Route endpoints always stay at their coordinates.
          for (let j = 0; j < 90; j++) {
            const r = 6 * Math.sqrt(j);
            a = clamp(x + r * Math.cos(j * 2.4), 9, W - 9);
            b = clamp(y + r * Math.sin(j * 2.4), 9, H - 9);
            if (occupied.every(([u, v]) => Math.hypot(a - u, b - v) > 17))
              break;
          }
          occupied.push([a, b]);
        }
        if (journey) {
          const label = pin.firstElementChild as HTMLElement | null;
          if (label) {
            const margin = label.offsetWidth / 2 + 5;
            label.style.transform =
              "translateX(" + (clamp(x, margin, W - margin) - x) + "px)";
            label.dataset.above = String(
              y > H - 46 || (i % 2 === 0 && y >= 46),
            );
          }
        }
        pin.style.setProperty(
          "transform",
          "translate(-50%,-50%) translate(" + a + "px," + b + "px)",
          "important",
        );
      }
    }
    async function fallback() {
      renderer?.dispose();
      renderer = undefined;
      screen.hidden = true;
      canvas.hidden = false;
      try {
        const fn = await surface(light);
        if (disposed) return;
        paint = fn;
        resize();
        setStatus("ready");
      } catch {
        if (!disposed) setStatus("error");
      }
    }
    function lost() {
      if (renderer) void fallback();
    }
    screen.addEventListener("webglcontextlost", lost);
    const observer = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (!active) return;
      resize();
      if (!loading) {
        loading = true;
        gpuSurface(screen)
          .then((fn) => {
            if (disposed) {
              fn.dispose();
              return;
            }
            renderer = fn;
            screen.hidden = false;
            canvas.hidden = true;
            resize();
            setStatus("ready");
          })
          .catch(() => {
            if (!disposed) void fallback();
          });
      }
      frame = requestAnimationFrame(draw);
    });
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    observer.observe(el);
    invalidate.current = () => {
      dirty = true;
    };
    return () => {
      disposed = true;
      screen.removeEventListener("webglcontextlost", lost);
      renderer?.dispose();
      observer.disconnect();
      ro.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [atlas]);
  useEffect(() => {
    target.current = selected
      ? { lon: selected.lon, lat: selected.lat, zoom: 1.64 }
      : start();
  }, [selected, atlas.scope]);
  function zoom(factor: number) {
    target.current = null;
    cam.current.zoom = clamp(cam.current.zoom * factor, 1, 5);
    invalidate.current();
  }
  function release(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId);
  }
  function restore() {
    target.current = start();
    setPaused(reduced.current);
    reset();
  }
  return (
    <>
      <div className="earth-stage" ref={stage}>
        <canvas ref={gpu} aria-hidden="true" />
        <canvas ref={earth} hidden aria-hidden="true" />
        <canvas
          ref={overlay}
          aria-label={t("Перетащите глобус для поворота", "Drag to rotate")}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
            target.current = null;
            setPaused(true);
          }}
          onPointerMove={(e) => {
            const pts = pointers.current,
              prev = pts.get(e.pointerId);
            if (!prev) return;
            const [x, y] = prev,
              other = [...pts.entries()].find(
                ([id]) => id !== e.pointerId,
              )?.[1];
            pts.set(e.pointerId, [e.clientX, e.clientY]);
            if (other) {
              zoom(
                Math.hypot(e.clientX - other[0], e.clientY - other[1]) /
                  Math.max(1, Math.hypot(x - other[0], y - other[1])),
              );
              return;
            }
            const c = cam.current,
              k = 145 / e.currentTarget.clientWidth / c.zoom;
            c.lon = wrap(c.lon + (x - e.clientX) * k);
            c.lat = clamp(c.lat + (e.clientY - y) * k, -90, 90);
            invalidate.current();
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onLostPointerCapture={release}
        />
        {atlas.points.map((p, i) => (
          <button
            type="button"
            className="earth-pin"
            data-hub={p.id === "venue"}
            key={p.id}
            ref={(el) => {
              pins.current[i] = el;
            }}
            style={{ color: p.color || atlas.color }}
            aria-label={name(p)}
            title={name(p)}
            aria-pressed={p === selected}
            onClick={() => choose(p)}
          >
            {atlas.scope === "journey" && (
              <span className="earth-city" data-above={i % 2 === 0}>
                {name(p)}
              </span>
            )}
          </button>
        ))}
        {status !== "ready" && (
          <span className="earth-status">
            {status === "loading"
              ? t("Загрузка глобуса…", "Loading…")
              : t("Текстура недоступна", "Texture unavailable")}
          </span>
        )}
      </div>
      <div className="earth-tools">
        {atlas.speed > 0 && (
          <button
            type="button"
            onClick={() => {
              if (selected) reset();
              setPaused(!(paused || selected));
            }}
          >
            {paused || selected ? t("Вращать", "Rotate") : t("Пауза", "Pause")}
          </button>
        )}
        <button
          type="button"
          aria-label={t("Отдалить", "Zoom out")}
          onClick={() => zoom(1 / 1.35)}
        >
          −
        </button>
        <button
          type="button"
          aria-label={t("Приблизить", "Zoom in")}
          onClick={() => zoom(1.35)}
        >
          +
        </button>
        <button type="button" onClick={restore}>
          {t("Общий вид", "Reset")}
        </button>
      </div>
    </>
  );
}
