import {localizePublicMetadata} from "@/lib/public-metadata";
import {getLocale} from "@/lib/locale";
export async function generateMetadata() {
  return localizePublicMetadata({
  title: "Карта первого концерта",
  description: "Интерактивная карта команд и номеров первого концерта Flyvision.",
}, await getLocale());
}

export default function MapLayout({ children }: { children: React.ReactNode }) {
  return children;
}
