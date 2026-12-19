import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Карта первого концерта",
  description: "Интерактивная карта команд и номеров первого концерта Flyvision.",
};

export default function MapLayout({ children }: { children: React.ReactNode }) {
  return children;
}
