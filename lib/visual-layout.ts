import { z } from "zod";

export const layoutPrefix = "visual:layout:";
export const layoutId = (page: string) => layoutPrefix + page;
export function isPublicLayoutPage(page: string) {
  return /^\/(?!\/)(?!admin(?:\/|$)|backstage(?:\/|$)|api(?:\/|$)|_next(?:\/|$))[A-Za-z0-9_./%\-]*$/.test(page) && !page.includes("..") && page.length <= 240;
}
const selectorPattern = /^body(?: > [a-z][a-z0-9-]*(?:\.[a-zA-Z_][a-zA-Z0-9_-]*|:nth-of-type\([1-9][0-9]{0,3}\))){0,30}$/;
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const pixels = z.number().finite().min(-2000).max(2000);
const size = z.number().finite().min(0).max(2000);
export const elementStyleSchema = z.object({
  fontSize: size.optional(), fontFamily:z.enum(["inherit","Inter","Montserrat","Arial","Georgia"]).optional(), fontWeight: z.enum(["300", "400", "500", "600", "700", "800", "900"]).optional(),
  lineHeight: z.number().min(0.5).max(5).optional(), letterSpacing: pixels.optional(),
  textAlign: z.enum(["left", "center", "right", "justify"]).optional(),
  display:z.enum(["block","inline-block","flex","grid"]).optional(), flexDirection:z.enum(["row","row-reverse","column","column-reverse"]).optional(),
  alignItems:z.enum(["start","center","end","stretch"]).optional(), justifyContent:z.enum(["start","center","end","space-between","space-around","space-evenly"]).optional(),
  color: color.optional(), backgroundColor: color.optional(),
  marginTop: pixels.optional(), marginRight: pixels.optional(), marginBottom: pixels.optional(), marginLeft: pixels.optional(),
  paddingTop: size.optional(), paddingRight: size.optional(), paddingBottom: size.optional(), paddingLeft: size.optional(),
  width: size.optional(), height: size.optional(), maxWidth: size.optional(), borderRadius: size.optional(), gap: size.optional(),
  x: pixels.optional(), y: pixels.optional(), order: z.number().int().min(-100).max(100).optional(),
  opacity: z.number().min(0).max(1).optional(), hidden: z.boolean().optional(),
  gradient: z.union([z.literal("none"), z.object({from:color,to:color,angle:z.number().min(0).max(360),fromOpacity:z.number().min(0).max(1),toOpacity:z.number().min(0).max(1)})]).optional(),
}).strict();
export type ElementStyle = z.infer<typeof elementStyleSchema>;
const layoutSchema = z.array(z.object({selector:z.string().max(800).regex(selectorPattern),desktop:elementStyleSchema.optional(),mobile:elementStyleSchema.optional()}).strict()).max(150);
export type LayoutRule = z.infer<typeof layoutSchema>[number];
export function parseLayout(value: string | null | undefined): LayoutRule[] | null {
  if (!value) return [];
  try { const result = layoutSchema.safeParse(JSON.parse(value)); return result.success && new Set(result.data.map(rule=>rule.selector)).size===result.data.length ? result.data : null; }
  catch { return null; }
}
export function elementSelector(element: HTMLElement): string {
  const parts: string[] = [];
  let current: HTMLElement | null = element;
  while (current && current !== document.body) {
    const tag: string = current.localName;
    const siblings = Array.from(current.parentElement?.children ?? []).filter(sibling => sibling.localName === tag);
    const stableClass=Array.from(current.classList).find(name=>/^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(name)&&! /^(?:is-|has-|active$|show$|visible$|fv-reveal)/.test(name)&&siblings.filter(sibling=>sibling.classList.contains(name)).length===1);
    parts.unshift(stableClass?`${tag}.${stableClass}`:`${tag}:nth-of-type(${siblings.indexOf(current)+1})`);
    current = current.parentElement;
  }
  return ["body", ...parts].join(" > ");
}
export function styleDeclarations(style: ElementStyle) {
  const declarations: string[] = [];
  const pixelKeys = ["fontSize","letterSpacing","marginTop","marginRight","marginBottom","marginLeft","paddingTop","paddingRight","paddingBottom","paddingLeft","width","height","maxWidth","borderRadius","gap"] as const;
  for (const key of pixelKeys) if (style[key] !== undefined) declarations.push(`${key.replace(/[A-Z]/g,letter=>"-"+letter.toLowerCase())}:${style[key]}px`);
  for (const key of ["fontFamily","fontWeight","lineHeight","textAlign","color","backgroundColor","order","opacity","display","flexDirection","alignItems","justifyContent"] as const) if (style[key] !== undefined) declarations.push(`${key.replace(/[A-Z]/g,letter=>"-"+letter.toLowerCase())}:${style[key]}`);
  if (style.color) declarations.push(`-webkit-text-fill-color:${style.color}`);
  if (style.x !== undefined || style.y !== undefined) declarations.push(`translate:${style.x??0}px ${style.y??0}px`);
  if (style.hidden) declarations.push("display:none");
  return declarations.map(declaration=>declaration+" !important;").join("");
}
export function gradientCss(gradient: NonNullable<ElementStyle["gradient"]>) {
  if (gradient === "none") return "";
  const rgba = (hex:string, opacity:number) => `rgba(${parseInt(hex.slice(1,3),16)},${parseInt(hex.slice(3,5),16)},${parseInt(hex.slice(5,7),16)},${opacity})`;
  return `linear-gradient(${gradient.angle}deg, ${rgba(gradient.from,gradient.fromOpacity)}, ${rgba(gradient.to,gradient.toOpacity)})`;
}
