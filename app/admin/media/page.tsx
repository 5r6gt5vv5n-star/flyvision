import { deleteRecordAction, saveAlbumAction, saveVideoAction } from "@/app/admin/actions";
import { AdminField, AdminNotice, AdminPageHeading, AdminShell } from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { localized } from "@/lib/site-content";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

export const dynamic = "force-dynamic";

function VideoForm({ video }: { video?: { id: string; url: string; posterUrl: string | null; titleI18n: unknown; published: boolean } }) {
  return (
    <form action={saveVideoAction} className="admin-record-body">
      {video && <input type="hidden" name="id" value={video.id} />}
      <div className="admin-form-grid">
        <AdminField label="Название" name="title" defaultValue={video ? localized(video.titleI18n) : ""} required />
        <AdminField label="Ссылка на видео" name="url" type="url" defaultValue={video?.url ?? ""} placeholder="https://…" required />
        <AdminField label="Обложка (путь в public)" name="posterUrl" defaultValue={video?.posterUrl ?? ""} />
        <label className="admin-field admin-field--check"><input type="checkbox" name="published" defaultChecked={video?.published ?? true} /><span>Показывать в медиа</span></label>
      </div>
      <div className="admin-record-actions"><button className="admin-primary-button" type="submit">{video ? "Сохранить видео" : "Добавить видео"} <span>→</span></button></div>
    </form>
  );
}

function AlbumForm({ album }: { album?: { id: string; titleI18n: unknown; published: boolean; photos: { url: string }[] } }) {
  return (
    <form action={saveAlbumAction} className="admin-record-body">
      {album && <input type="hidden" name="id" value={album.id} />}
      <div className="admin-form-grid">
        <AdminField label="Название фотоальбома" name="title" defaultValue={album ? localized(album.titleI18n) : ""} required />
        <label className="admin-field"><span>Пути к фото — по одному в строке</span><textarea name="photos" placeholder={"/images/about-1.jpg\n/images/about-2.jpg"} defaultValue={album?.photos.map((photo) => photo.url).join("\n") ?? ""} /></label>
        <label className="admin-field admin-field--check"><input type="checkbox" name="published" defaultChecked={album?.published ?? false} /><span>Показывать на странице «Медиа»</span></label>
      </div>
      <div className="admin-record-actions"><button className="admin-primary-button" type="submit">{album ? "Сохранить фотоальбом" : "Создать фотоальбом"} <span>→</span></button></div>
    </form>
  );
}

export default async function AdminMediaPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const admin = await requireAdmin();
  const [{ saved, error }, videos, albums] = await Promise.all([
    searchParams,
    prisma.video.findMany({where:{deletedAt:null},orderBy: { id: "desc" } }),
    prisma.album.findMany({where:{deletedAt:null},include: { photos: { orderBy: { sortOrder: "asc" } } }, orderBy: { id: "desc" } }),
  ]);
  return (
    <AdminShell active="media" email={admin.email}>
      <AdminPageHeading eyebrow="ФОТО И ВИДЕО" title="Медиатека" description="Добавляйте видео и обложки. Изображения сайта указываются локальным путём из папки public." />
      {saved && <AdminNotice>Медиаматериал сохранён.</AdminNotice>}{error && <AdminNotice type="error">{error === "album" ? "Укажите название фотоальбома." : error === "image" ? "Проверьте пути к изображениям: только локальные пути из public, по одному на строку." : "Укажите ссылку, начинающуюся с http:// или https://."}</AdminNotice>}
      <section className="admin-panel-card"><div className="admin-section-heading"><span>＋</span><div><h2>Фотоальбом</h2><p>Добавьте локальные изображения из public/images по одному пути на строку.</p></div></div><AlbumForm /></section>
      <section className="admin-record-list">{albums.map((album) => <details className="admin-record" key={album.id}><summary><span className={`admin-pill ${album.published ? "admin-pill--unread" : ""}`}>{album.published ? "На сайте" : "Черновик"}</span><span className="admin-record-title"><strong>{localized(album.titleI18n)}</strong><small>{album.photos.length} фото</small></span></summary><AlbumForm album={album} /><form action={deleteRecordAction} className="admin-record-actions"><input type="hidden" name="id" value={album.id} /><input type="hidden" name="entity" value="album" /><ConfirmSubmitButton className="admin-danger-button" message="Переместить фотоальбом в корзину?">В корзину</ConfirmSubmitButton></form></details>)}</section>
      <section className="admin-panel-card"><div className="admin-section-heading"><span>＋</span><div><h2>Новое видео</h2><p>Вставьте публичную ссылку на ролик.</p></div></div><VideoForm /></section>
      <section className="admin-record-list">{videos.length ? videos.map((video) => <details className="admin-record" key={video.id}><summary><span className={`admin-pill ${video.published ? "admin-pill--unread" : ""}`}>{video.published ? "На сайте" : "Скрыто"}</span><span className="admin-record-title"><strong>{localized(video.titleI18n) || "Видео Flyvision"}</strong><small>{video.url}</small></span></summary><VideoForm video={video} /><form action={deleteRecordAction} className="admin-record-actions"><input type="hidden" name="id" value={video.id} /><input type="hidden" name="entity" value="video" /><ConfirmSubmitButton className="admin-danger-button" message="Переместить видео в корзину?">В корзину</ConfirmSubmitButton></form></details>) : <div className="admin-empty">Видеоматериалов пока нет.</div>}</section>
    </AdminShell>
  );
}
