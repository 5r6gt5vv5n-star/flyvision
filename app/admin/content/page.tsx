import LinkArrow from "@/components/LinkArrow";
import Link from "next/link";
import { saveSiteContentAction } from "@/app/admin/actions";
import { AdminField, AdminNotice, AdminPageHeading, AdminShell } from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/admin-auth";
import { HOME_DRAFT_KEY,parseHomeDraft } from "@/lib/home-editor";
import HomeDraftAutosave from "@/components/admin/HomeDraftAutosave";
import { prisma } from "@/lib/prisma";
import { getSiteText } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export default async function AdminContentPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const admin = await requireAdmin();
  const { saved, error } = await searchParams;
  const draft=parseHomeDraft((await prisma.siteSetting.findUnique({where:{key:HOME_DRAFT_KEY}}))?.value);
  const events=await prisma.event.findMany({where:{published:true,deletedAt:null},select:{slug:true,year:true,city:true}});
  const [homeEdition,homeLogo,homeTitleEn,homeSubtitleEn,homeTitle, homeSubtitle, homeImage, home2026Image, concertTitle, concertDate, concertButton, concertImage] = await Promise.all([
    getSiteText("home.activeEdition","china-2027"),
    getSiteText("home.hero.logo","/images/china-2027-logo.png"),
    getSiteText("home.hero.title.en","China has a new song for Flyvision"),
    getSiteText("home.hero.subtitle.en","Welcome to Asia"),
    getSiteText("home.hero.title", "У Китая есть новая песня для Flyvision"),
    getSiteText("home.hero.subtitle", "Добро пожаловать в Азию"),
    getSiteText("home.hero.image", "/images/hero-bg-beijing.jpg"),
    getSiteText("home.card.2026.image", "/images/flyvision-bg-purple.jpg"),
    getSiteText("concert.2026.title", "ПЕРВЫЙ КОНЦЕРТ"),
    getSiteText("concert.2026.date", "16 ИЮНЯ 2026 · УЛЬЯНОВСК · «КОМПАС»"),
    getSiteText("concert.2026.button", "ОТКРЫТЬ ГЛОБУС"),
    getSiteText("concert.2026.image", "/images/flyvision-bg-purple.jpg"),
  ]);
  return (
    <AdminShell active="content" email={admin.email}>
      <AdminPageHeading eyebrow="ВИЗУАЛЬНЫЙ РЕДАКТОР" title="Главная и первый концерт" description="Тексты и изображения главных экранов. Для изображений указывайте путь из папки public, например /images/hero-bg-beijing.jpg." />
      <p><Link className="admin-primary-button" href="/admin/site">Редактировать весь сайт <LinkArrow/></Link></p>
      {saved && <AdminNotice>Изменения сохранены и опубликованы.</AdminNotice>}
      {error && <AdminNotice type="error">Путь к изображению должен вести в папку public и содержать только буквы, цифры, дефис или слеш.</AdminNotice>}
      <form action={saveSiteContentAction} className="admin-editor-form">
        <section className="admin-panel-card">
          <div className="admin-section-heading"><span>01</span><div><h2>Главная страница</h2><p>Сохраняем китайский дом и исходное оформление.</p></div></div>
          <div className="admin-form-grid">
            <label className="admin-field"><span>Активный выпуск главной</span><select name="homeEdition" defaultValue={draft.values.homeEdition??homeEdition}>{events.map(e=><option key={e.slug} value={e.slug}>{e.year} · {e.city}</option>)}</select></label>
            <AdminField label="Логотип первого экрана" name="homeLogo" defaultValue={draft.values.homeLogo??homeLogo}/>
            <AdminField label="Главный заголовок" name="homeTitle" defaultValue={draft.values.homeTitle??homeTitle} required />
            <AdminField label="Подзаголовок" name="homeSubtitle" defaultValue={draft.values.homeSubtitle??homeSubtitle} required />
            <AdminField label="Заголовок (EN)" name="homeTitleEn" defaultValue={draft.values.homeTitleEn??homeTitleEn}/>
            <AdminField label="Подзаголовок (EN)" name="homeSubtitleEn" defaultValue={draft.values.homeSubtitleEn??homeSubtitleEn}/>
            <AdminField label="Фото первого экрана" name="homeImage" defaultValue={draft.values.homeImage??homeImage} />
            <AdminField label="Фото карточки 2026" name="home2026Image" defaultValue={draft.values.home2026Image??home2026Image} />
          </div>
        </section>
        <section className="admin-panel-card">
          <div className="admin-section-heading"><span>02</span><div><h2>Первый концерт · Ульяновск</h2><p>Информация на отдельной странице и фон сцены.</p></div></div>
          <div className="admin-form-grid">
            <AdminField label="Заголовок" name="concertTitle" defaultValue={draft.values.concertTitle??concertTitle} required />
            <AdminField label="Дата, город и площадка" name="concertDate" defaultValue={draft.values.concertDate??concertDate} required />
            <AdminField label="Текст кнопки карты" name="concertButton" defaultValue={draft.values.concertButton??concertButton} required />
            <AdminField label="Фоновое изображение" name="concertImage" defaultValue={draft.values.concertImage??concertImage} />
          </div>
        </section>
        <HomeDraftAutosave initialRevision={draft.revision}/><div className="admin-save-row"><p>Черновик доступен для предварительного просмотра.</p><button className="admin-primary-button" type="submit">Опубликовать изменения <span>→</span></button></div>
      </form>
    </AdminShell>
  );
}
