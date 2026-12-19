import type { StageScene } from "@/lib/show-plan";

export default function StageScenePreview({ scene }: { scene: StageScene }) {
  const rear = [80, 210, 430, 560],
    front = [145, 495];
  return (
    <svg
      className="show-stage stage-scene-preview"
      viewBox="0 0 640 330"
      role="img"
      aria-label={`Схема сцены: ${scene.name}`}
    >
      <rect
        x="28"
        y="34"
        width="584"
        height="255"
        rx="14"
        fill={scene.floor}
        stroke="#777"
      />
      <rect
        x="202"
        y="48"
        width="236"
        height="68"
        rx="4"
        fill={scene.screenColor}
        stroke="#999"
      />
      <text
        x="320"
        y="85"
        fill="white"
        stroke="#000"
        strokeWidth="2.5"
        paintOrder="stroke"
        textAnchor="middle"
        fontSize="13"
      >
        {scene.screenText.slice(0, 35) || "ЭКРАН"}
      </text>
      {rear.map((x, i) => (
        <g key={x}>
          <path
            d={`M${x} 40 L${x - 70} 245 L${x + 70} 245 Z`}
            fill={scene.lights[i]}
            opacity=".28"
          />
          <circle cx={x} cy="40" r="11" fill={scene.lights[i]} stroke="#aaa" />
          <text x={x} y="22" fill="#888" textAnchor="middle" fontSize="12">
            З{i + 1}
          </text>
        </g>
      ))}
      {front.map((x, i) => (
        <g key={x}>
          <path
            d={`M${x} 282 L${x - 95} 105 L${x + 95} 105 Z`}
            fill={scene.lights[i + 4]}
            opacity=".22"
          />
          <circle
            cx={x}
            cy="282"
            r="11"
            fill={scene.lights[i + 4]}
            stroke="#aaa"
          />
          <text x={x} y="312" fill="#888" textAnchor="middle" fontSize="12">
            П{i + 1}
          </text>
        </g>
      ))}
      {scene.objects.map((object) => (
        <g
          key={object.id}
          transform={`translate(${55 + object.x * 5.3},${132 + object.y * 1.25})`}
        >
          {object.kind === "artist" ? (
            <>
              <circle cy="-10" r="8" fill={object.color} />
              <path
                d="M0 -3v18m-12 -9 12 -7 12 7m-12 9-9 13m9-13 9 13"
                stroke={object.color}
                strokeWidth="4"
                strokeLinecap="round"
              />
            </>
          ) : (
            <rect
              x="-16"
              y="-12"
              width="32"
              height="26"
              rx="4"
              fill={object.color}
              stroke="#bbb"
            />
          )}
          <text
            y="37"
            fill="#fff"
            stroke="#000"
            strokeWidth="2.5"
            paintOrder="stroke"
            textAnchor="middle"
            fontSize="12"
          >
            {object.label.slice(0, 24)}
          </text>
        </g>
      ))}
    </svg>
  );
}
