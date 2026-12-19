import {localizePublicMetadata} from "@/lib/public-metadata";
import {getLocale} from "@/lib/locale";
export async function generateMetadata() {
  return localizePublicMetadata({
  title: "Участники первого концерта",
  description: "Профили команд и участников первого концерта Flyvision.",
}, await getLocale());
}

export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return children;
}
