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

import { useTranslate } from "./LocaleProvider";

export default function EarthStage({
  atlas,
  flat,
  selected,
  choose,
  reset,
  name,
}: {
  atlas: Atlas;
  flat: boolean;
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
    const v = home(flat, atlas.scope);
    if (!flat && atlas.scope === "guests") {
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
  const loaded = useRef<ReturnType<typeof surface> | null>(null);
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
    let active = false,
      disposed = false,
      loading = false,
      paint: Awaited<ReturnType<typeof surface>> | undefined;
    let frame = 0,
      last = 0,
      dirty = true,
      W = 0,
      H = 0,
      quick = false;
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
      const ratio = Math.min(
        window.devicePixelRatio,
        (quick ? 360 : light ? 480 : 860) / Math.max(W, H),
      );
      canvas.width = Math.round(W * ratio);
      canvas.height = Math.round(H * ratio);
      ink.canvas.width = W * 2;
      ink.canvas.height = H * 2;
      ink.setTransform(2, 0, 0, 2, 0, 0);
      dirty = true;
    }
    function draw(now: number) {
      if (!active || disposed) return;
      frame = requestAnimationFrame(draw);
      if (now - last < (light ? 48 : 30) || !W || !H) return;
      const dt = Math.min(80, now - last);
      last = now;
      const c = cam.current,
        d = target.current;
      const moving = !!d || pointers.current.size > 0;
      if (quick !== moving) {
        quick = moving;
        resize();
      }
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
        !flat &&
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
      paint?.(ctx, c, flat);
      const project = geometry(c, flat, W, H);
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
          if (prev === undefined || (flat && Math.abs(prev - x) > W / 2))
            ink.moveTo(x, y);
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
        if (!flat && !paused && !selected && !reduced.current && atlas.speed) {
          const progress = (now % 6200) / 5400;
          if (progress < 1) {
            const index = progress * (trail.length - 1),
              k = Math.floor(index),
              t = index - k;
            const [x, y, z] = trail[k],
              [nx, ny, nz] = trail[k + 1];
            if (z > 0 && nz > 0) {
              ink.beginPath();
              ink.arc(x + (nx - x) * t, y + (ny - y) * t, 2.7, 0, Math.PI * 2);
              ink.fillStyle = "#fff";
              ink.shadowBlur = 10;
              ink.fill();
              ink.shadowBlur = 0;
            }
          }
        }
      }
      ink.restore();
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
    const observer = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (!active) return;
      resize();
      if (!loading) {
        loading = true;
        (loaded.current ??= surface(light))
          .then((fn) => {
            if (!disposed) {
              paint = fn;
              dirty = true;
              setStatus("ready");
            }
          })
          .catch(() => {
            if (!disposed) setStatus("error");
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
      observer.disconnect();
      ro.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [atlas, flat, paused, selected]);
  useEffect(() => {
    target.current = selected
      ? { lon: selected.lon, lat: selected.lat, zoom: flat ? 2.6 : 1.64 }
      : start();
  }, [selected, flat, atlas.scope]);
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
      <div className="earth-stage" ref={stage} data-flat={flat}>
        <canvas ref={earth} aria-hidden="true" />
        <canvas
          ref={overlay}
          aria-label={t("Перетащите карту для поворота", "Drag to rotate")}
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
              k = (flat ? 360 : 145) / e.currentTarget.clientWidth / c.zoom;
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
              ? t("Загрузка карты…", "Loading…")
              : t("Текстура недоступна", "Texture unavailable")}
          </span>
        )}
      </div>
      <div className="earth-tools">
        {!flat && atlas.speed > 0 && (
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
