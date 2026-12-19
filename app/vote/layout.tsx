import {localizePublicMetadata} from "@/lib/public-metadata";
import {getLocale} from "@/lib/locale";
export async function generateMetadata() {
  return localizePublicMetadata({
  title: "Видео и голосование",
  description: "Материалы первого концерта Flyvision и актуальная информация о голосовании.",
}, await getLocale());
}

export default function VoteLayout({ children }: { children: React.ReactNode }) {
  return children;
}
