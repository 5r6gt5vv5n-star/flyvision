import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { getVisualContent, getVisualEditorFields } from "@/lib/visual-content-server";
import { visualPage } from "@/lib/visual-content";
import { AdminPageHeading, AdminShell } from "@/components/admin/AdminShell";
import SiteEditor from "../../site/SiteEditor";

export const dynamic = "force-dynamic";

export default async function PageTextEditor({ searchParams }: {searchParams: Promise<{page?: string}>}) {
  const admin = await requireAdmin();
  const [values, editor, params] = await Promise.all([getVisualContent(), getVisualEditorFields(), searchParams]);
  const fields = editor.fields.filter(field => field.kind === "text");
  const pages = [...new Set(fields.flatMap(field => [field.page, ...(field.pages ?? [])]))];
  const requested = params.page ?? "/";
  const matched = pages.includes(requested) || requested === "all" ? requested : visualPage(requested, pages);
  const initialPage = pages.includes(matched) || matched === "all" ? matched : "all";
  return (
    <AdminShell email={admin.email} active="pages/text">
      <AdminPageHeading title="Тексты страниц" description="Выберите страницу, найдите нужную фразу и сохраните её. Текст сразу обновится на сайте."/>
      <div className="panel-shortcuts"><Link href="/admin/pages">Список страниц</Link><Link href="/admin/site">Полный редактор сайта</Link></div>
      <SiteEditor key={initialPage} fields={fields} initialValues={{...values,...editor.recordValues}} initialPage={initialPage} textOnly/>
    </AdminShell>
  );
}
