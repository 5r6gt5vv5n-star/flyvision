import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Отряды и города",
  description: "Девять команд и городов первого концерта Flyvision.",
};

export default function GroupsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
