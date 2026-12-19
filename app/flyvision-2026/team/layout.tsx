import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Участники первого концерта",
  description: "Профили команд и участников первого концерта Flyvision.",
};

export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return children;
}
