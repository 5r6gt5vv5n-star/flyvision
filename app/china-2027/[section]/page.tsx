import { pageMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";
import { beijingSections } from "@/lib/beijing-sections";
import { getAtlas } from "@/lib/atlas-server";
import { getLocale } from "@/lib/locale";
import ConcertGlobe from "@/components/ConcertGlobe";
import BeijingContent from "./BeijingContent";

type Props = { params: Promise<{ section: string }> };
async function sectionOf({ params }: Props) {
  const { section } = await params;
  return beijingSections.find((item) => item.slug === section) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const item = await sectionOf(props);
  const locale = await getLocale();
  const title = locale === "en" ? item.en : item.ru;
  return pageMetadata(item.path, locale, title + " | Flyvision China 2027",
    locale === "en" ? title + " for the Beijing edition of Flyvision Song Contest 2027."
      : title + " — материалы выпуска Flyvision China 2027, посвящённого Пекину.",
  );
}
export default async function BeijingPage(props: Props) {
  const item = await sectionOf(props);
  const [participants, guests] =
    item.slug === "map"
      ? await Promise.all([getAtlas("participants"), getAtlas("guests")])
      : [];
  const points =
    participants && guests
      ? [
          ...participants.points,
          ...guests.points.map(p=>({...p,guest:true})).filter(
            (p) =>
              p.id !== "venue" &&
              !participants.points.some((other) => other.id === p.id),
          ),
        ]
      : [];
  return (
    <main className="fv-media-page fv-container">
      <BeijingContent item={item} />
      {participants && (
        <ConcertGlobe title="" intro="" atlas={{ ...participants, points }} />
      )}
    </main>
  );
}
