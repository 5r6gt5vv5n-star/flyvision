
import { SiteText } from "@/components/VisualContent";
import MediaSlot from "@/components/MediaSlot";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Площадка", description: "Информация о месте проведения следующего выпуска Flyvision." };
export default function VenuePage() { return <main className="fv-ticket-page fv-container fv-edition-china"><p className="fv-eyebrow"><SiteText contentId="visual:text:app_venue_page:1we7wkn" fallback={"Flyvision China · 2027"}/></p><h1><SiteText contentId="visual:text:app_venue_page:me67ai" fallback={"Площадка"}/></h1><p><SiteText contentId="visual:text:app_venue_page:1jni5to" fallback={"Место проведения следующего концерта пока не объявлено. Пекин — творческая айдентика выпуска, а не подтверждённая площадка."}/></p><MediaSlot contentId="visual:image:app_venue_page:16ncos0" ratio="16 / 9"/></main>; }
