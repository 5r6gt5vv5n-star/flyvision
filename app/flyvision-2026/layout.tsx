import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Flyvision 2026", template: "%s | Flyvision 2026" },
  description: "Материалы первого концерта Flyvision в Ульяновске.",
  openGraph: {
    title: "Flyvision 2026",
    description: "Материалы первого концерта Flyvision в Ульяновске.",
    images: [{ url: "/images/flyvision-bg-purple.jpg", alt: "Сцена первого концерта Flyvision" }],
  },
};

export default function Flyvision2026Layout({ children }: { children: React.ReactNode }) {
  return children;
}
