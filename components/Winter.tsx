import { useEffect, useRef } from "react";
import { animate } from "./winterArt";
import type { CSSProperties } from "react";
import "./winter.css";

// Stable positions and negative delays keep the first frame identical on server and client.
const flakes = Array.from(
  { length: 48 },
  (_, i) =>
    ({
      left: ((i * 61.803 + 3) % 100) + "%",
      width: 2 + ((i * 7) % 4),
      opacity: 0.32 + ((i * 13) % 34) / 100,
      animationDuration: 12 + ((i * 7) % 11) + "s",
      animationDelay: -((i * 13.31) % (12 + ((i * 7) % 11))) + "s",
      "--drift": ((i * 47) % 88) - 44 + "px",
    }) as CSSProperties,
);

export function Garland({ footer = false }: { footer?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => animate(ref.current, false), []);
  return (
    <canvas
      aria-hidden="true"
      ref={ref}
      className={footer ? "fv-lights fv-lights--footer" : "fv-lights"}
    />
  );
}

export default function Winter() {
  return (
    <>
      <Garland />
      <div className="fv-snow" aria-hidden="true">
        {flakes.map((style, i) => (
          <i key={i} style={style} />
        ))}
      </div>
    </>
  );
}
