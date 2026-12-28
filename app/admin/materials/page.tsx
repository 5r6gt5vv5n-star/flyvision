import RecordList from "@/components/admin/RecordList";
import { publicPages } from "@/lib/public-pages";
import LinkArrow from "@/components/LinkArrow";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { AdminShell, AdminPageHeading, AdminNotice } from "@/components/admin/AdminShell";
import MediaSlot from "@/components/MediaSlot";
import ImageField from "@/components/admin/ImageField";
import { getVisualContent, getVisualEditorFields } from "@/lib/visual-content-server";
import { resolveVisualImage } from "@/lib/visual-content";
import { uploadMissingMaterial } from "./actions";
import publicImages from "@/lib/public-image-files.json";
export const dynamic = "force-dynamic";

export default async function Materials({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string; all?: string }>;
}) {
  const admin = await requireAdmin(),
    { saved, error, all } = await searchParams;
  const [values, editor, assets] = await Promise.all([
    getVisualContent(),
    getVisualEditorFields(),
    prisma.mediaAsset.findMany({ select: { id: true } }),
  ]);
  const content = { ...values, ...editor.recordValues };
  const existing = new Set([...assets.map((a) => `/api/media/${a.id}`), ...publicImages]);
  const fields = editor.fields.filter(
    (field) => field.kind === "image" || (field.kind === "background" && field.record),
  );
  const statuses = await Promise.all(
    fields.map(async (field) => {
      const source = field.record
        ? (content[field.id] ?? field.initial)
        : resolveVisualImage(content, field.initial, field.id);
      let missing = !source;
      if (source?.startsWith("/api/media/")) missing = !existing.has(source);
      else if (source?.startsWith("/images/")) missing = !existing.has(source);
      return { field, source, missing };
    }),
  );
  const filtered = statuses.filter((s) => all === "1" || s.missing);
  const groups = new Map<string, typeof filtered>();
  for (const entry of filtered) {
    const page = entry.field.page;
    groups.set(page, [...(groups.get(page) ?? []), entry]);
  }
  return (
    <AdminShell email={admin.email} active="materials">
      <AdminPageHeading
        title={all === "1" ? "Фотографии сайта" : "Недостающие фото"}
        description="Все пустые фотографии и обложки сайта. Загрузите файл прямо в нужное место."
      />
      {saved && <AdminNotice>Фотография сохранена на сайте.</AdminNotice>}
      {error && <AdminNotice type="error">{error}</AdminNotice>}
      <div className="admin-panel-card">
        <p>
          <strong>{statuses.filter((s) => s.missing).length}</strong> материалов требуют фото или замены.
        </p>
        <Link
          className="admin-secondary-button"
          href={all === "1" ? "/admin/materials" : "/admin/materials?all=1"}
        >
          {all === "1" ? "Показать только недостающие" : "Показать все фотографии для редактирования"}
        </Link>
      </div>
      {!!groups.size && (
        <RecordList
          placeholder="Страница или название фото"
          rows={[...groups].map(([page, entries]) => {
            const title = publicPages.find(([url]) => url === page)?.[1] ?? page;
            return {
              id: page,
              text: [title, page, ...entries.map((e) => e.field.label)].join(" "),
              content: (
                <details className="admin-record">
                  <summary>
                    <span className="admin-record-title">
                      <strong>{title}</strong>
                      <small>{page}</small>
                    </span>
                    <span className="admin-pill">{entries.length}</span>
                  </summary>
                  <div className="admin-record-body">
                    {page.startsWith("/") && (
                      <Link className="desk-more" href={page} target="_blank">
                        Открыть страницу <LinkArrow />
                      </Link>
                    )}
                    <div className="admin-material-grid">
                      {entries.map(({ field, source, missing }) => (
                        <article className="admin-material-item" key={field.id}>
                          <MediaSlot src={missing ? "" : source} ratio="16 / 9" />
                          <strong>{field.label}</strong>
                          <form action={uploadMissingMaterial}>
                            <input type="hidden" name="id" value={field.id} />
                            <input
                              type="hidden"
                              name="hasValue"
                              value={Object.hasOwn(content, field.id) ? "1" : "0"}
                            />
                            <input type="hidden" name="expected" value={content[field.id] ?? ""} />
                            <ImageField
                              name="image"
                              autoSave
                              label="Фотография"
                              defaultValue={missing ? "" : source}
                            />
                            <button className="admin-primary-button">
                              {missing ? "Добавить фото" : "Сохранить фото"}
                            </button>
                          </form>
                        </article>
                      ))}
                    </div>
                  </div>
                </details>
              ),
            };
          })}
        />
      )}
      {!filtered.length && <p>Все фотографии и обложки заполнены.</p>}
    </AdminShell>
  );
}
