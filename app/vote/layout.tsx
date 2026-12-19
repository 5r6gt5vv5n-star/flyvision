import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Видео и голосование",
  description: "Материалы первого концерта Flyvision и актуальная информация о голосовании.",
};

export default function VoteLayout({ children }: { children: React.ReactNode }) {
  return children;
}
