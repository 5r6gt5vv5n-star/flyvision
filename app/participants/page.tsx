import LinkArrow from "@/components/LinkArrow";
import {localizePublicMetadata} from "@/lib/public-metadata";
import {getLocale} from "@/lib/locale";

import { SiteImage, SiteText, SiteValue } from "@/components/VisualContent";
import Link from "next/link";
import { getPublishedParticipants } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return localizePublicMetadata({
  title: "Участники и команды",
  description: "Команды первого концерта Flyvision и информация о следующем составе.",
}, await getLocale());
}

export default async function ParticipantsPage() {
  const participants = await getPublishedParticipants();
  return (
    <main className="participants-page">
      <div className="participants-content">
        <p className="eyebrow"><SiteText contentId="visual:text:app_participants_page:14mod3i" fallback={"УЧАСТНИКИ FLYVISION"}/></p>
        <h1 className="participants-title"><SiteText contentId="visual:text:app_participants_page:f3kn6p" fallback={"Команды и участники"}/></h1>

        <div className="participants-editions">
          <section className="participants-edition-card participants-edition-card--2026">
            <p className="participants-edition-label"><SiteText contentId="visual:text:app_participants_page:1suoao2" fallback={"ПЕРВЫЙ КОНЦЕРТ · 2026"}/></p>
            <h2><SiteText contentId="visual:text:app_participants_page:tv2f3e" fallback={"9 отрядов"}/></h2>
            <p><SiteText contentId="visual:text:app_participants_page:k4efu9" fallback={"Команды и музыкальные номера первого концерта."}/></p>
            <Link href="/flyvision-2026/groups" className="participants-link"><SiteText contentId="visual:text:app_participants_page:oobx9i" fallback={"Открыть команды "}/><span aria-hidden="true"><LinkArrow/></span>
            </Link>
            {participants.length > 0 && <div className="participants-inline-list">{participants.map((participant) => <article key={participant.id} className="participants-inline-item">{participant.photoUrl && <SiteImage src={participant.photoUrl} alt="" />}<span><strong><SiteValue scope="app_participants_page" value={participant.name}/></strong><small><SiteValue scope="app_participants_page" value={participant.song}/> · {participant.countryCode}</small></span></article>)}</div>}
          </section>

          <section className="participants-edition-card participants-edition-card--china">
            <p className="participants-edition-label"><SiteText contentId="visual:text:app_participants_page:iuxmee" fallback={"ПЕКИН · 2027"}/></p>
            <h2><SiteText contentId="visual:text:app_participants_page:191rab3" fallback={"Flyvision China"}/></h2>
            <p><SiteText contentId="visual:text:app_participants_page:1g57ojq" fallback={"Участники конкурса и гости концерта представлены отдельно."}/></p>
            <Link href="/china-2027/participants" className="participants-link"><SiteText contentId="visual:text:app_participants_page:1kzgjr" fallback={"Участники "}/><span aria-hidden="true"><LinkArrow/></span>
            </Link>
            <Link href="/china-2027/guests" className="participants-link"><SiteText contentId="visual:text:china.roster.guests" fallback="Гости концерта"/> <LinkArrow/></Link>
          </section>
        </div>
      </div>
    </main>
  );
}
