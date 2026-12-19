import {requireAdmin} from "@/lib/admin-auth";
import {prisma} from "@/lib/prisma";
import {HOME_DRAFT_KEY,parseHomeDraft} from "@/lib/home-editor";
import {getSiteText,localImagePath} from "@/lib/site-content";
import Link from "next/link";
export const dynamic="force-dynamic";
export default async function HomePreview(){
 await requireAdmin();
 const draft=parseHomeDraft((await prisma.siteSetting.findUnique({where:{key:HOME_DRAFT_KEY}}))?.value);
 const [title,subtitle,image,logo]=await Promise.all([getSiteText("home.hero.title","У Китая есть новая песня для Flyvision"),getSiteText("home.hero.subtitle","Добро пожаловать в Азию"),getSiteText("home.hero.image","/images/hero-bg-beijing.jpg"),getSiteText("home.hero.logo","/images/china-2027-logo.png")]);
 return <main className="admin-preview-page"><header><h1>Предпросмотр главной</h1><Link href="/admin/content">← Редактор</Link></header><div className="admin-preview-devices">{[["Компьютер","desktop"],["Телефон","phone"]].map(([label,device])=><section key={device}><h2>{label}</h2><div className={"admin-preview-"+device} style={{backgroundImage:`linear-gradient(90deg,#120e167c,#120e1620),url("${localImagePath(draft.values.homeImage??image,image)}")`}}><img src={localImagePath(draft.values.homeLogo??logo,logo)} alt="Flyvision"/><h3>{draft.values.homeTitle??title}</h3><p>{draft.values.homeSubtitle??subtitle}</p></div></section>)}</div></main>;
}
