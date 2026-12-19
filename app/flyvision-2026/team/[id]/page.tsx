"use client";
import { SiteText, SiteValue } from "@/components/VisualContent";


import MediaSlot from "@/components/MediaSlot";
import { useParams } from "next/navigation";
import Link from "next/link";
import {archiveTeamVkUrl} from "@/lib/archive-teams";

type TeamData = {
  id: string;
  type: "team" | "guest" | "venue";
  number?: string;
  country: string;
  artist: string;
  photo: string;
  extraPhotos?: string[];
  vkLink?: string;
  video?: string;
};

const teams: TeamData[] = [
  {
    id: "team-1",
    type: "team",
    number: "ОТРЯД 1",
    country: "Россия, Москва",
    artist: "Вики Шоу",
    photo: "/images/team-1-moscow.jpg",
    vkLink: archiveTeamVkUrl(1),
  },
  {
    id: "team-2",
    type: "team",
    number: "ОТРЯД 2",
    country: "Россия, Санкт-Петербург",
    artist: "Поли Котик",
    photo: "/images/team-2-spb.jpg",
    vkLink: archiveTeamVkUrl(2),
  },
  {
    id: "team-3",
    type: "team",
    number: "ОТРЯД 3",
    country: "Норвегия",
    artist: "Александр Рыбак",
    photo: "/images/team-3-norway.jpg",
    vkLink: archiveTeamVkUrl(3),
  },
  {
    id: "team-4",
    type: "team",
    number: "ОТРЯД 4",
    country: "Россия, Сибирь",
    artist: "Диско,тека Авария",
    photo: "/images/team-4-siberia.jpg",
    vkLink: archiveTeamVkUrl(4),
  },
  {
    id: "team-5",
    type: "team",
    number: "ОТРЯД 5",
    country: "Россия, Казань",
    artist: "Марьяна Локель",
    photo: "/images/team-5-kazan.jpg",
    vkLink: archiveTeamVkUrl(5),
  },
  {
    id: "team-6",
    type: "team",
    number: "ОТРЯД 6",
    country: "Россия, Мурманск",
    artist: "Анна Немченко",
    photo: "/images/team-6-murmansk.jpg",
    vkLink: archiveTeamVkUrl(6),
  },
  {
    id: "team-7",
    type: "team",
    number: "ОТРЯД 7",
    country: "Россия, Владивосток",
    artist: "Ваня Дмитриенко",
    photo: "/images/team-7-vladivostok.jpg",
    vkLink: archiveTeamVkUrl(7),
  },
  {
    id: "team-8",
    type: "team",
    number: "ОТРЯД 8",
    country: "Беларусь",
    artist: "Ёлка Прованс",
    photo: "/images/team-8-belarus.jpg",
    vkLink: archiveTeamVkUrl(8),
  },
  {
    id: "team-9",
    type: "team",
    number: "ОТРЯД 9",
    country: "Россия, Омск",
    artist: "Надежда Кадышева",
    photo: "/images/team-9-omsk.jpg",
    vkLink: archiveTeamVkUrl(9),
  },
  {
    id: "venue",
    type: "venue",
    country: "Ульяновск",
    artist: "Место проведения",
    photo: "/images/slide-1.jpg",
  },
  {
    id: "guest-1",
    type: "guest",
    country: "Греция",
    artist: "AKYLAS — FERTO",
    photo: "/images/guest-greece.jpg",
    video: "/videos/akylas-small.mp4",
  },
  {
    id: "guest-2",
    type: "guest",
    country: "Грузия",
    artist: "BZIKEBI — On Replay",
    photo: "/images/guest-georgia.jpg",
    video: "/videos/bzikebi-small.mp4",
  },
  {
    id: "guest-3",
    type: "guest",
    country: "США",
    artist: "LADY GAGA — Bad Romance",
    photo: "/images/guest-usa.jpg",
    video: "/videos/lady-gaga-small.mp4",
  },
];

export default function TeamPage() {
  const params = useParams();
  const id = params?.id as string;
  const team = teams.find((t) => t.id === id);

  if (!team) {
    return (
      <main className="team-page">
        <div className="team-layout">
          <div className="team-text-side">
            <h1 className="team-title"><SiteText contentId="visual:text:app_flyvision-2026_team_id_page:12s79s9" fallback={"СТРАНИЦА НЕ НАЙДЕНА"}/></h1>
            <p className="team-description"><SiteText contentId="visual:text:app_flyvision-2026_team_id_page:as05xs" fallback={"Такой страницы не существует."}/></p>
            <div className="team-buttons">
              <Link href="/flyvision-2026/map" className="team-back-btn"><SiteText contentId="visual:text:app_flyvision-2026_team_id_page:166ls0l" fallback={"← ВЕРНУТЬСЯ К КАРТЕ"}/></Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="team-page">
      <div className="team-layout">
        {/* ФОТО СЛЕВА */}
        <div className="team-photo-side">
          <MediaSlot src={team.photo} ratio="3 / 4" className="team-photo"/>
        </div>

        {/* ТЕКСТ СПРАВА */}
        <div className="team-text-side">
          {team.number && (
            <span className="team-number"><SiteValue scope="app_flyvision-2026_team_id_page" value={team.number}/></span>
          )}
          <h1 className="team-title"><SiteValue scope="app_flyvision-2026_team_id_page" value={team.country}/></h1>
          {team.type !== "venue" && (
            <p className="team-artist"><SiteText contentId="visual:text:app_flyvision-2026_team_id_page:15erjs6" fallback={"Номер по мотивам: "}/><SiteValue scope="app_flyvision-2026_team_id_page" value={team.artist}/></p>
          )}

          <div className="team-description-block">
            {team.type === "team" && (
              <p className="team-description"><SiteText contentId="visual:text:app_flyvision-2026_team_id_page:8re82b" fallback={"Материал первого выпуска об отряде, представлявшем "}/><SiteValue scope="app_flyvision-2026_team_id_page" value={team.country}/><SiteText contentId="visual:text:app_flyvision-2026_team_id_page:j9vye7" fallback={". Указанный артист — источник музыкального или сценического образа; оригинальный исполнитель в концерте не участвовал."}/></p>
            )}
            {team.type === "guest" && (
              <p className="team-description"><SiteText contentId="visual:text:app_flyvision-2026_team_id_page:1wrw8pl" fallback={"Пародийный сценический номер, вдохновлённый этим музыкальным образом. Его исполнили участники Flyvision, а не оригинальный артист."}/></p>
            )}
            {team.type === "venue" && (
              <p className="team-description"><SiteText contentId="visual:text:app_flyvision-2026_team_id_page:z9bypu" fallback={"Первый концерт Flyvision состоялся 16 июня 2026 года в Ульяновске, в лагере «Компас»."}/></p>
            )}
          </div>

          <div className="team-buttons">
            {team.vkLink && (
              <a
                href={team.vkLink}
                target="_blank"
                rel="noopener noreferrer"
                className="team-vk-btn"
              ><SiteText contentId="visual:text:app_flyvision-2026_team_id_page:xvph8u" fallback={"СМОТРЕТЬ В VK →"}/></a>
            )}

            {team.type === "team" && <Link href="/flyvision-2026/groups" className="team-back-btn"><SiteText contentId="visual:text:archive:back-to-teams" fallback="← К участникам"/></Link>}
            <Link href="/flyvision-2026/map" className="team-back-btn"><SiteText contentId="visual:text:app_flyvision-2026_team_id_page:1yu6kwk" fallback={"← К КАРТЕ"}/></Link>
          </div>
        </div>
      </div>

      {/* ВИДЕО — если есть (гости) */}
      {team.video && (
        <div className="team-video-wrapper">
          <video
            controls
            className="team-video"
            src={team.video}
          />
        </div>
      )}
    </main>
  );
}