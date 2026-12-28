import { AdminPageHeading, AdminShell } from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/admin-auth";
import { maps, type Scope } from "@/lib/atlas";
import { readAtlas } from "@/lib/atlas-server";
import MapEditor from "./MapEditor";
export const dynamic = "force-dynamic";
export default async function MapsPage({
  searchParams,
}: {
  searchParams: Promise<{ map?: string }>;
}) {
  const admin = await requireAdmin();
  const scope = (await searchParams).map ?? "archive";
  const data = await readAtlas(
    Object.hasOwn(maps, scope) ? (scope as Scope) : "archive",
    true,
  );
  return (
    <AdminShell email={admin.email} active="maps">
      <AdminPageHeading
        title="Карты и глобус"
        description="Настройте точки и линии. Предпросмотр обновляется сразу, посетители увидят изменения после сохранения."
      />
      {data.base.some(p => p.id.startsWith("backstage-") && !p.href) && (
        <p>Точки из Backstage видны только в предпросмотре. Сохранение карты не публикует состав.</p>
      )}
      <MapEditor key={data.atlas.scope + data.revision} {...data} />
    </AdminShell>
  );
}
