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

const colors = ["#fc77fc", "#11d989", "#ffda22", "#b249f0", "#338dff"];

// Vary each span without moving the lights during hydration or navigation.
const spans = [
  { width: 134, sag: 7, angles: [29, -33] },
  { width: 184, sag: 10, angles: [-24, 36, -8] },
  { width: 156, sag: 6, angles: [38, -26, 18] },
  { width: 207, sag: 9, angles: [-32, 12, 31] },
  { width: 120, sag: 5, angles: [14, -37] },
  { width: 178, sag: 11, angles: [-18, 30, -10] },
  { width: 165, sag: 7, angles: [36, -31, 22] },
  { width: 220, sag: 9, angles: [-13, 27, -34, 15] },
  { width: 127, sag: 6, angles: [33, -22] },
];
const period = spans.reduce((total, span) => total + span.width, 0);

export function Garland({ footer = false }: { footer?: boolean }) {
  const pattern = footer ? "fv-footer-garland" : "fv-header-garland";
  let start = 0;
  let index = 0;
  return (
    <div
      className={footer ? "fv-lights fv-lights--footer" : "fv-lights"}
      aria-hidden="true"
    >
      <svg width="100%" height="28">
        <defs>
          {colors.map((color, i) => (
            <radialGradient id={`${pattern}-glow-${i}`} key={color}>
              <stop offset="0" stopColor={color} stopOpacity=".78" />
              <stop offset=".26" stopColor={color} stopOpacity=".55" />
              <stop offset=".58" stopColor={color} stopOpacity=".17" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </radialGradient>
          ))}
          <pattern
            id={pattern}
            width={period}
            height="28"
            patternUnits="userSpaceOnUse"
            x={footer ? -320 : 0}
          >
            {spans.map(({ width, sag, angles }) => {
              const x = start;
              start += width;
              return (
                <g key={x} transform={`translate(${x} 1)`}>
                  <path
                    d={`M0 0 Q${width / 2} ${sag * 2} ${width} 0`}
                    stroke="currentColor"
                    fill="none"
                  />
                  {angles.map((angle, i) => {
                    const n = index++;
                    const color = n % colors.length;
                    const t =
                      (i + 0.5 + (((n * 7) % 11) - 5) * 0.016) / angles.length;
                    const y = 4 * sag * t * (1 - t);
                    return (
                      <g
                        key={i}
                        transform={`translate(${width * t} ${y}) rotate(${angle})`}
                      >
                        <circle cy="4.3" r="13" fill={`url(#${pattern}-glow-${color})`} />
                        <path
                          d="M0 0v2"
                          stroke="currentColor"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M-2.6 1Q0 0 2.6 1C5.7 3.7 2.5 8.4 0 8.4S-5.7 3.7-2.6 1Z"
                          fill={colors[color]}
                        />
                        <ellipse cx="-1" cy="3" rx="1" ry="1.4" fill="white" opacity=".34" />
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </pattern>
        </defs>
        <rect width="100%" height="28" fill={`url(#${pattern})`} />
      </svg>
    </div>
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
