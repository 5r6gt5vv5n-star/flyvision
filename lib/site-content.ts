import {publicText} from "./public-language";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { guestKey, isKnownGuest } from "./vote-results";

export function publishedNewsWhere(): Prisma.NewsWhereInput {
  return { published:true,deletedAt:null, AND:[{OR:[{publishedAt:null},{publishedAt:{lte:new Date()}}]},{OR:[{eventId:null},{event:{published:true,deletedAt:null}}]}] };
}

export async function getSiteText(key: string, fallback: string): Promise<string> {
  if (!process.env.DATABASE_URL) return fallback;
  try {
    const setting = await prisma.siteSetting.findUnique({ where: { key } });
    return typeof setting?.value === "string" && setting.value.trim()
      ? setting.value
      : fallback;
  } catch {
    return fallback;
  }
}

export function localImagePath(value: string | null | undefined, fallback: string) {
  if (!value || !/^\/(?!\/)[A-Za-z0-9_./%\-]+$/.test(value) || value.includes("..")) return fallback;
  return value;
}

export async function getPublishedNews() {
  if (!process.env.DATABASE_URL) return [];
  try {
    return await prisma.news.findMany({
      where: publishedNewsWhere(),
      orderBy: [{ sortOrder: "asc" }, { publishedAt: "desc" }],
      take: 30,
    });
  } catch {
    return [];
  }
}

export async function getPublishedParticipants(eventSlug = "flyvision-2026", kind: "contestant" | "guest" = "contestant") {
  if (!process.env.DATABASE_URL) return [];
  try {
    const people = await prisma.participant.findMany({
      where: { visible: true, deletedAt:null, event: { slug: eventSlug, published:true, deletedAt:null } },
      orderBy: [{ sortOrder: "asc" }, { runningOrder: "asc" }],
    });
    const settings = await prisma.siteSetting.findMany({ where: { key: { in: people.map(p => guestKey(p.id)) } } });
    const guests = new Set(settings.filter(s => s.value === true).map(s => s.key));
    return people.filter(p => (guests.has(guestKey(p.id)) || isKnownGuest(p.name, eventSlug)) === (kind === "guest"));
  } catch {
    return [];
  }
}

export async function getPublishedVideos() {
  if (!process.env.DATABASE_URL) return [];
  try {
    return await prisma.video.findMany({
      where: { published: true, deletedAt:null, OR:[{eventId:null},{event:{published:true,deletedAt:null}}] },
      orderBy: { id: "desc" },
      take: 20,
    });
  } catch {
    return [];
  }
}

export async function getPublishedAlbums() {
  if (!process.env.DATABASE_URL) return [];
  try {
    return await prisma.album.findMany({
      where: { published: true, deletedAt:null, OR:[{eventId:null},{event:{published:true,deletedAt:null}}] },
      include: { photos: { orderBy: { sortOrder: "asc" } } },
      orderBy: { id: "desc" },
      take: 20,
    });
  } catch {
    return [];
  }
}

export async function getPublicEvent(slug: string) {
  if (!process.env.DATABASE_URL) return null;
  try {
    return await prisma.event.findFirst({ where: { slug,published:true,deletedAt:null } });
  } catch {
    return null;
  }
}

export async function getUpcomingEvents() {
  if (!process.env.DATABASE_URL) return [];
  try {
    return await prisma.event.findMany({ where: { status: "UPCOMING", published:true,deletedAt:null }, orderBy: { startsAt: "asc" }, take: 8 });
  } catch {
    return [];
  }
}

export function localized(value: unknown, locale = "ru") {
  if (typeof value === "string") return publicText(value,locale === "en" ? "en" : "ru");
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    const preferred = [record[locale],record.ru,record.en].find(item=>typeof item === "string" && item.trim());
    return typeof preferred === "string" ? publicText(preferred,locale === "en" ? "en" : "ru") : "";
  }
  return "";
}

export async function getPublishedEvents() {
  if(!process.env.DATABASE_URL)return null;
  try{return await prisma.event.findMany({where:{published:true,deletedAt:null},orderBy:[{year:"asc"},{startsAt:"asc"}],include:{winner:true}});}catch{return null;}
}
