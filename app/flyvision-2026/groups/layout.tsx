import {localizePublicMetadata} from "@/lib/public-metadata";
import {getLocale} from "@/lib/locale";
export async function generateMetadata() {
  return localizePublicMetadata({
  title: "Отряды и города",
  description: "Девять команд и городов первого концерта Flyvision.",
}, await getLocale());
}

export default function GroupsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
