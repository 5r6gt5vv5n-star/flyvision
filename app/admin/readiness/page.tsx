import { randomUUID } from "node:crypto";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { getConcertCategories, getConcertReadiness, concertCategoryPrefix, concertReadinessPrefix, type ConcertCategory } from "@/lib/concert-readiness";
import { AdminShell, AdminPageHeading, AdminNotice } from "@/components/admin/AdminShell";
import ConcertReadiness from "@/components/ConcertReadiness";
import "@/app/backstage/backstage.css";

export const dynamic = "force-dynamic";

async function saveCategory(form: FormData) {
  "use server";
  await requireAdmin();
  const existingKey = String(form.get("key") ?? "");
  const categories = await getConcertCategories();
  if (existingKey && !categories.some(item => item.key === existingKey)) redirect("/admin/readiness?error=1");
  const key = existingKey || "custom-" + randomUUID();
  const ru = String(form.get("ru") ?? "").trim().slice(0, 100);
  const en = String(form.get("en") ?? "").trim().slice(0, 100);
  const color = String(form.get("color") ?? "");
  const description = String(form.get("description") ?? "").trim().slice(0, 500);
  const enabled = form.get("enabled") === "on";
  const initial = Number(form.get("initial") ?? 0);
  if (!ru || !/^#[0-9a-f]{6}$/i.test(color) || !Number.isInteger(initial) || initial < 0 || initial > 100) {
    redirect("/admin/readiness?error=1");
  }
  const value = { ru, en, color, description, enabled };
  const configKey = concertCategoryPrefix + key;
  await prisma.$transaction(async tx => {
    await tx.siteSetting.upsert({ where: { key: configKey }, create: { key: configKey, value }, update: { value } });
    if (!existingKey) {
      await tx.siteSetting.create({ data: { key: concertReadinessPrefix + key, value: initial } });
    }
  });
  for (const path of ["/admin/readiness", "/admin/backstage", "/backstage", "/china-2027"]) revalidatePath(path);
  redirect("/admin/readiness?saved=1");
}

function CategoryForm({ category }: { category?: ConcertCategory }) {
  return (
    <form action={saveCategory} className="admin-form-grid readiness-category-form">
      <input type="hidden" name="key" value={category?.key ?? ""}/>
      <label className="admin-field"><span>Название</span><input name="ru" placeholder="Например, свет и звук" defaultValue={category?.ru} maxLength={100} required/></label>
      <label className="admin-field"><span>Название на английском</span><input name="en" defaultValue={category?.en} maxLength={100}/></label>
      <label className="admin-field"><span>Описание задачи для команды</span><textarea name="description" rows={2} defaultValue={category?.description} maxLength={500}/></label>
      <label className="admin-field"><span>Цвет индикатора</span><input type="color" name="color" defaultValue={category?.color ?? "#c3a5ff"}/></label>
      {!category && <label className="admin-field"><span>Начальный прогресс, %</span><input type="number" min={0} max={100} name="initial" defaultValue={0} required/></label>}
      <label className="admin-field admin-field--check"><input type="checkbox" name="enabled" defaultChecked={category?.enabled ?? true}/> <span>Включить в общую готовность и показывать</span></label>
      <div className="admin-form-actions"><button className="admin-primary-button">{category ? "Сохранить настройки" : "Добавить направление"}</button></div>
    </form>
  );
}

export default async function ReadinessPage({ searchParams }: {searchParams: Promise<{ saved?: string; error?: string }>}) {
  const admin = await requireAdmin();
  const [categories, progress, params] = await Promise.all([getConcertCategories(), getConcertReadiness(), searchParams]);
  return (
    <AdminShell email={admin.email} active="readiness">
      <AdminPageHeading title="Готовность концерта" description="Добавляйте направления, выбирайте названия, цвета и описания. Общая готовность изменяется автоматически."/>
      {params.saved && <AdminNotice>Настройки сохранены. Изменения уже доступны в Backstage.</AdminNotice>}
      {params.error && <AdminNotice type="error">Проверьте название, цвет и процент.</AdminNotice>}
      <details className="admin-panel-card work-create">
        <summary>＋ Добавить направление</summary>
        <div className="admin-record-body"><CategoryForm/></div>
      </details>
      <ConcertReadiness data={progress} editable/>
      <section className="admin-panel-card">
        <h2>Настройки направлений</h2>
        <p>Отключённые направления можно вернуть в любой момент. Их прогресс сохраняется.</p>
        <div className="admin-record-list">
          {categories.map(category => <details className="admin-record" key={category.key}>
            <summary><span className="readiness-color-dot" style={{ backgroundColor: category.color }}/><strong>{category.ru}</strong><span className="admin-pill">{category.enabled ? "Активно" : "Скрыто"}</span></summary>
            <div className="admin-record-body"><CategoryForm category={category}/></div>
          </details>)}
        </div>
      </section>
      <Link href="/backstage?section=readiness" className="admin-secondary-button">Открыть готовность в Backstage</Link>
    </AdminShell>
  );
}
