import { getLocale } from "@/lib/locale";
import { pageMetadata } from "@/lib/seo";
import { isPublicPagePath } from "@/lib/public-pages";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const path = "/flyvision-2026/team/" + encodeURIComponent(id);
  if (!isPublicPagePath(path)) return { robots: { index: false } };
  const locale = await getLocale();
  const en = locale === "en";
  const number = id.split("-")[1];
  const title = id === "venue" ? (en ? "Concert venue" : "Площадка концерта")
    : id.startsWith("guest-") ? (en ? "Guest act " : "Гостевой номер ") + number
    : (en ? "Team " : "Отряд ") + number;
  return pageMetadata(path, locale, title,
    title + (en ? " at the first Flyvision Song Contest in Ulyanovsk, 16 June 2026."
      : " на первом конкурсе Flyvision в Ульяновске 16 июня 2026 года."));
}

export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return children;
}
