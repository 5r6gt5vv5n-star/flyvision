import type { Cue } from "@/lib/show-plan";

export default function CueStage({cue}:{cue:Cue}) {
  const color=cue.color;
  return <svg className="show-stage" viewBox="0 0 640 330" role="img" aria-label="Предварительная схема, четыре задних и два передних прибора">
    <rect x="28" y="34" width="584" height="255" rx="14" fill="#141414" stroke="#525252"/>
    <rect x="202" y="48" width="236" height="68" rx="4" fill={cue.id==="countdown"?"#af2222":"#343434"} stroke="#777"/>
    <text x="320" y="78" fill="white" textAnchor="middle" fontSize="13">ЭКРАН</text>
    <text x="320" y="96" fill="white" textAnchor="middle" fontSize="11">{cue.id==="countdown"?"30–0":"Графика"}</text>
    {[80,210,430,560].map((x,i)=><g key={x}><path d={`M${x} 40 L${x-70} 245 L${x+70} 245 Z`} fill={color} opacity=".18"/><circle cx={x} cy="40" r="11" fill={color}/><text x={x} y="22" fill="#ccc" textAnchor="middle" fontSize="11">З{i+1}</text></g>)}
    {[145,495].map((x,i)=><g key={x}><path d={`M${x} 282 L${x-95} 105 L${x+95} 105 Z`} fill={color} opacity=".16"/><circle cx={x} cy="282" r="11" fill={color}/><text x={x} y="312" textAnchor="middle" fill="#ccc" fontSize="11">П{i+1}</text></g>)}
    {Array.from({length:Math.min(cue.performance?.roles.length??(cue.kind==="host"?2:0),8)},(_,i)=><g key={i} transform={`translate(${320+(i-(Math.min(cue.performance?.roles.length??2,8)-1)/2)*38},190)`}><circle cy="-11" r="7" fill="#ddd"/><path d="M0 -3v23m-11 -10 11 -9 11 9m-11 10-10 15m10-15 10 15" stroke="#ddd" strokeWidth="4" strokeLinecap="round"/></g>)}
  </svg>;
}
