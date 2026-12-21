import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.flyvision-song.ru";
const routes = [
  "",
  "/about",
  "/calendar",
  "/china-2027",
  "/china-2027/about",
  "/china-2027/participants",
  "/china-2027/guests",
  "/contact",
  "/editions",
  "/flyvision-2026",
  "/flyvision-2026/about",
  "/flyvision-2026/akylas-ferto",
  "/flyvision-2026/bzikebi",
  "/flyvision-2026/groups",
  "/flyvision-2026/guests",
  "/flyvision-2026/lady-gaga",
  "/flyvision-2026/map",
  "/history-concerts",
  "/journey",
  "/media",
  "/news",
  "/news/beijing",
  "/privacy",
  "/terms",
  "/tickets",
  "/venue",
  "/vote",
];
const participantRoutes = [
  ...Array.from({ length: 9 }, (_, index) => `/flyvision-2026/team/team-${index + 1}`),
  "/flyvision-2026/team/venue",
  "/flyvision-2026/team/guest-1",
  "/flyvision-2026/team/guest-2",
  "/flyvision-2026/team/guest-3",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return [...routes, ...participantRoutes].map((route) => ({
    url: new URL(route, siteUrl).toString(),
    changeFrequency: route === "/news" ? "weekly" : "monthly",
    priority: route === "" ? 1 : route.startsWith("/china-2027") || route.startsWith("/flyvision-2026") ? 0.8 : 0.6,
  }));
}
