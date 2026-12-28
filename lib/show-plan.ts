import { z } from "zod";

export const SHOW_PLAN_KEY = "private:china-2027:show-plan";
export const LIBRARY_ID = "flyvision-2027-shared-audio";
const seconds = z.number().int().min(0).max(86400);
const id = z.string().regex(/^[a-z0-9-]+$/).max(80);
const name = z.string().trim().min(1).max(120);
const settingsSchema = z.object({
  start: seconds.max(86399), targetEnd: seconds.max(86399),
  delay: seconds.max(900), opening: seconds.min(120).max(360),
  gagaInterview: seconds.min(60).max(300), officialOpening: seconds.min(120).max(300),
  introduction: seconds.min(30).max(240), audienceInterview: seconds.min(120).max(480),
  voting: seconds.min(180).max(600), results: seconds.min(60).max(300),
  closing: seconds.min(60).max(300), minimumChange: seconds.min(180).max(900),
  audienceAfter: id,
});
const artistSchema = z.object({ id, name, minimumChange: seconds.min(180).max(900).nullable(), preparation: seconds.max(900) });
const performanceSchema = z.object({
  id, sourceActId: z.string().min(1).max(100).optional(), country: name, flag: z.string().max(12), title: name, guest: z.boolean(),
  duration: seconds.min(1).max(3600), castComplete: z.boolean(), unknownRoles: z.string().max(500),
  roles: z.array(z.object({ artistId: id, role: name })).max(50),
});
const cueCommandsSchema = z.object({ light: z.string().max(500), audio: z.string().max(500), screen: z.string().max(500), trigger: z.enum(["auto","manual"]), color: z.string().regex(/^#[0-9a-f]{6}$/i) });
const sceneColor = z.string().regex(/^#[0-9a-f]{6}$/i);
export const stageSceneSchema = z.object({
  id, name, floor: sceneColor, screenColor: sceneColor, screenText: z.string().max(120),
  lights: z.array(sceneColor).length(6), notes: z.string().max(2000),
  objects: z.array(z.object({id, label: name, x:z.number().min(0).max(100), y:z.number().min(0).max(100), color:sceneColor, kind:z.enum(["artist","prop"])})).max(35),
  target: z.string().max(150).nullable(),
});
export type StageScene = z.infer<typeof stageSceneSchema>;
export const showPlanSchema = z.object({
  revision: z.number().int().nonnegative(),
  settings: settingsSchema,
  artists: z.array(artistSchema).max(150),
  performances: z.array(performanceSchema).min(1).max(100),
  overrides: z.record(id, seconds.min(30).max(240)),
  commands: z.record(id, cueCommandsSchema),
  scenes: z.array(stageSceneSchema).max(100).default([]),
}).superRefine((plan, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: "custom", message });
  const artistIds = new Set(plan.artists.map(artist => artist.id));
  const performanceIds = new Set(plan.performances.map(performance => performance.id));
  if (artistIds.size !== plan.artists.length || performanceIds.size !== plan.performances.length) fail("Повторяющиеся идентификаторы.");
  if (!performanceIds.has(plan.settings.audienceAfter)) fail("Выберите номер для интервью в зале.");
  for (const p of plan.performances) {
    if (p.title.startsWith("— ") || p.title.endsWith(" —")) fail("Заполните исполнителя и название песни.");
    if (new Set(p.roles.map(r => r.artistId)).size !== p.roles.length || p.roles.some(r => !artistIds.has(r.artistId))) fail("Проверьте состав номера " + p.title);
    if (!p.castComplete && !p.unknownRoles.trim()) fail("Укажите неизвестные роли: " + p.title);
  }
  if (new Set(plan.scenes.map(s => s.id)).size !== plan.scenes.length || new Set(plan.scenes.flatMap(s=>s.target?[s.target]:[])).size !== plan.scenes.filter(s=>s.target).length) fail("Проверьте привязки сцен.");
  if (plan.settings.targetEnd <= plan.settings.start) fail("Конец слота должен быть позже начала.");
});
export type ShowPlan = z.infer<typeof showPlanSchema>;
export type Performance = ShowPlan["performances"][number];
export type Commands = z.infer<typeof cueCommandsSchema>;
export type CueKind = "opening" | "performance" | "host" | "interview" | "voting" | "results" | "closing";
export type Cue = Commands & { id: string; title: string; kind: CueKind; duration: number; start: number; end: number; number: number; performance?: Performance };

const role = (artistId: string, role = "Артист") => ({ artistId, role });
export function initialShowPlan(): ShowPlan {
  return {
    revision: 0,
    settings: { start: 48600, targetEnd: 52200, delay: 0, opening: 180, gagaInterview: 120, officialOpening: 180, introduction: 90, audienceInterview: 240, voting: 300, results: 120, closing: 120, minimumChange: 420, audienceAfter: "spain" },
    artists: [["arina","Арина"],["yana","Яна"],["polina","Полина"],["madina","Мадина"],["juliana","Юлиана"],["daryana","Дарьяна"],["ksusha","Ксюша"],["alya","Аля"],["tanya","Таня"],["angelina","Ангелина"],["dima","Дима"]].map(([id,name]) => ({id,name,minimumChange:null,preparation:0})),
    performances: [
      {id:"gaga",country:"США",flag:"US",title:"Lady Gaga — Poker Face",guest:true,duration:237,castComplete:true,unknownRoles:"",roles:[role("arina","Главная"),role("yana"),role("polina")]},
      {id:"france",country:"Франция",flag:"FR",title:"Франция — La Seine",guest:false,duration:168,castComplete:true,unknownRoles:"",roles:[role("alya"),role("tanya"),role("angelina"),role("juliana"),role("daryana")]},
      {id:"georgia",country:"Грузия",flag:"GE",title:"Bzikebi — We Do Not Sleep",guest:false,duration:183,castComplete:false,unknownRoles:"Два основных артиста, два чёрных ниндзя — TBD",roles:[role("ksusha")]},
      {id:"spain",country:"Испания",flag:"ES",title:"Испания — Supercreativa",guest:false,duration:223,castComplete:true,unknownRoles:"",roles:[role("tanya","Главная"),role("alya"),role("dima")]},
      {id:"britney",country:"США",flag:"US",title:"Britney Spears — Oops!",guest:false,duration:211,castComplete:true,unknownRoles:"",roles:[role("madina","Главная"),role("juliana"),role("daryana")]},
      {id:"selena",country:"Мексика",flag:"MX",title:"Selena Gomez — Me & My Girls",guest:false,duration:211,castComplete:false,unknownRoles:"Состав уточняется",roles:[]},
      {id:"china",country:"Китай",flag:"CN",title:"Lexie Liu — DIABLO",guest:false,duration:232,castComplete:true,unknownRoles:"",roles:[role("ksusha","Главная"),role("yana")]},
      {id:"ariana",country:"США",flag:"US",title:"Ariana Grande — 7 Rings",guest:true,duration:179,castComplete:true,unknownRoles:"",roles:[role("alya","Главная"),role("tanya"),role("angelina")]},
      {id:"hosts",country:"Россия",flag:"RU",title:"Ведущие — Сдавайся",guest:true,duration:201,castComplete:false,unknownRoles:"Ведущие уточняются",roles:[]},
    ],
    overrides: {}, commands: {}, scenes: [],
  };
}
const performanceLights: Record<string, [string,string]> = {
  gaga:["Синий, фиолетовый","#7950e8"],france:["Голубой, белый","#72bde8"],georgia:["Жёлтый, янтарный","#e5b337"],
  spain:["Красный, оранжевый","#e65e34"],britney:["Красный, холодный белый","#ef5350"],china:["Красный, холодный белый","#ef4444"],
  ariana:["Розовый, фиолетовый","#d06bd1"],belarus:["Белый, зелёный (предложение)","#76c68d"],russia:["Синий, голубой","#4a90e2"],
};
export function buildSchedule(plan: ShowPlan): Cue[] {
  const s = plan.settings;
  const cues: Cue[] = [];
  let cursor = s.start + s.delay;
  const add = (id: string, title: string, kind: CueKind, duration: number, commands: Commands, performance?: Performance) => {
    cues.push({id,title,kind,duration,start:cursor,end:cursor+duration,number:cues.length+1,performance,...(plan.commands[id] ?? commands)});
    cursor += duration;
  };
  const host: Commands = {light:"Свет лиц, приглушённый задний",audio:"Микрофоны ведущих",screen:"Фирменная графика",trigger:"manual",color:"#c8bfaa"};
  add("opening","Blackout сцены, музыка и видеозаставка","opening",s.opening-30,{light:"Blackout сценических приборов",audio:"Музыка",screen:"Видеозаставка",trigger:"auto",color:"#222222"});
  add("countdown","Отсчёт","opening",30,{light:"Blackout, безопасные акценты",audio:"Звуковой эффект",screen:"Красный фон, чёрные цифры 30–0",trigger:"auto",color:"#ab2020"});
  for (const [index,p] of plan.performances.entries()) {
    if (index > 1) add("intro-"+p.id,"Подводка ведущих","host",plan.overrides["intro-"+p.id] ?? s.introduction,host);
    const [light,color] = performanceLights[p.id] ?? ["Уточнить","#777777"];
    add("act-"+p.id,p.title,"performance",p.duration,{light,color,audio:"Фонограмма",screen:"Графика номера",trigger:index===0?"auto":"manual"},p);
    if (index===0) {
      add("gaga-interview",`Интервью · ${p.title.split(" — ")[0]}`,"interview",s.gagaInterview,host);
      add("official-opening","Официальное открытие ведущими","host",s.officialOpening,host);
    }
    if (p.id===s.audienceAfter) add("audience","Интервью в зрительном зале","interview",s.audienceInterview,{light:"Приглушить сцену, включить свет зала",audio:"Микрофон корреспондента",screen:"Фирменная графика",trigger:"manual",color:"#b9c9b0"});
  }
  add("voting","Голосование, QR-код","voting",s.voting,{...host,audio:"Фоновая музыка",screen:"QR-код"});
  add("results","Результаты и победитель","results",s.results,{...host,screen:"Результаты"});
  add("closing","Празднование и закрытие","closing",s.closing,{...host,light:"Праздничный свет",audio:"Музыка победителя — уточнить"});
  return cues;
}
export function artistIntervals(plan: ShowPlan, schedule = buildSchedule(plan)) {
  return plan.artists.map(artist => {
    const acts = schedule.filter(cue => cue.performance?.roles.some(r => r.artistId === artist.id));
    const intervals = schedule.filter(cue => acts.includes(cue) || (cue.id==="gaga-interview" && plan.performances[0].roles.some(r=>r.artistId===artist.id&&r.role==="Главная")));
    return { artist, acts, intervals, total: intervals.reduce((sum,cue)=>sum+cue.duration,0), changes: acts.slice(1).map((next,index) => {
      const previous = acts[index];
      const interview = intervals.find(c => c.id==="gaga-interview" && c.start===previous.end);
      const available = next.start-(interview?.end ?? previous.end);
      const required = (artist.minimumChange ?? plan.settings.minimumChange) + artist.preparation;
      return {artist,previous,next,available,required,conflict:available<required};
    }) };
  }).sort((a,b)=>b.total-a.total);
}
export function getShowSummary(plan: ShowPlan) {
  const schedule = buildSchedule(plan);
  const artists = artistIntervals(plan,schedule);
  const changes = artists.flatMap(item=>item.changes).sort((a,b)=>a.available-b.available);
  const start = schedule[0].start, end = schedule[schedule.length-1].end;
  return {schedule,artists,changes,start,end,duration:end-start,music:plan.performances.reduce((sum,p)=>sum+p.duration,0),overrun:end-plan.settings.targetEnd,conflicts:changes.filter(c=>c.conflict).length,minimum:changes[0]?.available ?? null};
}
export function durationLabel(value: number) {
  const absolute = Math.abs(value);
  return (value<0?"−":"")+Math.floor(absolute/60)+":"+String(absolute%60).padStart(2,"0");
}
export function clockLabel(value: number) {
  return [Math.floor(value/3600)%24,Math.floor(value/60)%60,value%60].map(n=>String(n).padStart(2,"0")).join(":");
}

export function splitTitle(title:string) {
  const [name, ...song] = title.split(" — ");
  return {title:name.trim(),song:song.join(" — ").trim()};
}

export function inShowOrder<T extends {showPerformanceId:string|null}>(acts:T[], plan:ShowPlan) {
  const positions=new Map(plan.performances.map((p,i)=>[p.id,i]));
  const order=(a:T)=>positions.get(a.showPerformanceId ?? "") ?? Infinity;
  return [...acts].sort((a,b)=>order(a)-order(b));
}

export function withoutPerformance(plan: ShowPlan, id: string): ShowPlan {
  const performances=plan.performances.filter(p=>p.id!==id);
  if (!performances.length) return plan;
  const settings=plan.settings.audienceAfter===id ? {...plan.settings,audienceAfter:performances[0].id} : plan.settings;
  const scenes=plan.scenes.map(s=>s.target==="performance:"+id?{...s,target:null}:s);
  const commands={...plan.commands}, overrides={...plan.overrides};
  delete commands["act-"+id];
  delete commands["intro-"+id];
  delete overrides["intro-"+id];
  return {...plan, performances,settings,scenes,commands,overrides};
}
