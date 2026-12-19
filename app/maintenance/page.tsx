import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import { redirect } from "next/navigation";
import "./maintenance.css";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Технические работы",
  robots: { index: false, follow: false },
};
export default async function MaintenancePage() {
  const [setting, session] = await Promise.all([
    prisma.siteSetting
      .findUnique({ where: { key: "site.maintenance" } })
      .catch(() => null),
    getAdminSession(),
  ]);
  const message =
    typeof setting?.value === "string" ? setting.value.trim() : "";
  if (!message && !session) redirect("/");
  return (
    <main className="maintenance-page">
      <div>
        <img src="/images/flyvision-header-logo.png" alt="Flyvision" />
        <h1>Технические работы</h1>
        <p>Извините, сайт временно недоступен.</p>
        <p>
          {message || "Мы обновляем сайт. Пожалуйста, зайдите немного позже."}
        </p>
        <a href="/">Обновить страницу</a>
      </div>
    </main>
  );
}
