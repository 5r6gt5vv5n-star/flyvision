import {localizePublicMetadata} from "@/lib/public-metadata";

import {getLocale} from "@/lib/locale";

import { SiteText } from "@/components/VisualContent";
import Link from "next/link";
import MediaSlot from "@/components/MediaSlot";
import { getPublishedAlbums, getPublishedVideos, localized, localImagePath } from "@/lib/site-content";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return localizePublicMetadata({ title: "Медиа", description: "Опубликованные фото и видео Flyvision." }, await getLocale());
}

export default async function MediaPage() {
  const uiLocale=await getLocale();

  const [videos, albums] = await Promise.all([getPublishedVideos(), getPublishedAlbums()]);
  return <main className="fv-media-page fv-container"><p className="fv-eyebrow"><SiteText contentId="visual:text:app_media_page:1ndumy0" fallback={"Flyvision"}/></p><h1><SiteText contentId="visual:text:app_media_page:1e0ncx4" fallback={"Медиа"}/></h1><p className="fv-media-intro"><SiteText contentId="visual:text:app_media_page:1qpz0bh" fallback={"Фото и видео появляются здесь после публикации."}/></p>
    {albums.length > 0 && <section><h2><SiteText contentId="visual:text:app_media_page:qz3igm" fallback={"Фотоальбомы"}/></h2><div className="fv-media-grid">{albums.map(album => <article className="fv-media-card" key={album.id}><div className="fv-media-photos">{album.photos.slice(0,3).map(photo => <MediaSlot contentId={`visual:record:photo:${photo.id}:url`} src={photo.url} alt={localized(photo.captionI18n,uiLocale) || localized(album.titleI18n,uiLocale)} key={photo.id} />)}</div><h3>{localized(album.titleI18n,uiLocale)}</h3></article>)}</div></section>}
    {videos.length > 0 && <section><h2><SiteText contentId="visual:text:app_media_page:1ybxgro" fallback={"Видео"}/></h2><div className="fv-media-grid">{videos.map(video => <a className="fv-media-card" key={video.id} href={video.url} target="_blank" rel="noopener noreferrer"><MediaSlot contentId={`visual:record:video:${video.id}:posterUrl`} src={video.posterUrl} kind="video" ratio="16 / 9"/><h3>{localized(video.titleI18n,uiLocale)}</h3><span><SiteText contentId="visual:text:app_media_page:4pbafi" fallback={"Смотреть ↗"}/></span></a>)}</div></section>}
    {albums.length === 0 && videos.length === 0 && <p className="fv-media-empty"><SiteText contentId="visual:text:app_media_page:ithzvt" fallback={"Опубликованных материалов пока нет. О первом концерте можно узнать в архиве."}/></p>}
    <Link className="fv-media-archive" href="/flyvision-2026"><SiteText contentId="visual:text:app_media_page:1smjgli" fallback={"Архив первого концерта ↗"}/></Link>
  </main>;
}
