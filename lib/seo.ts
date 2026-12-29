import type { Metadata } from "next";
import type { Locale } from "./locale";

export const siteUrl = new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://www.flyvision-song.ru");
export const siteName = "Flyvision Song Contest";

export function pageMetadata(
  path: string, locale: Locale, title: string, description: string,
  image = path.startsWith("/flyvision-2026") ? "/images/flyvision-bg-purple.jpg" : "/images/hero-bg-beijing.jpg",
): Metadata {
  const fullTitle = /flyvision/i.test(title) ? title : title + " | " + (path.startsWith("/flyvision-2026") ? "Flyvision 2026" : "Flyvision");
  const url = new URL(path, siteUrl);
  const images = [new URL(image, siteUrl).href];
  return {
    title: { absolute: fullTitle },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website", siteName, url, title: fullTitle, description, images,
      locale: locale === "en" ? "en_US" : "ru_RU",
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images },
  };
}

export function homeMetadata(locale: Locale) {
  return pageMetadata("/", locale,
    locale === "en" ? "Flyvision Song Contest — Official Website" : "Flyvision Song Contest — официальный сайт музыкального конкурса",
    locale === "en"
      ? "Explore the Flyvision Song Contest in Ulyanovsk. Meet the performers, watch the first show and follow news from Flyvision China 2027."
      : "Flyvision (Флайвижн) — музыкальный конкурс в Ульяновске. Участники, видео первого концерта, голосование и новости выпуска Flyvision China 2027.",
  );
}

export function websiteSchema(locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Flyvision",
    alternateName: [siteName, "Флайвижн"],
    url: new URL("/", siteUrl).href,
    description: homeMetadata(locale).description,
    inLanguage: ["ru", "en"],
  };
}
