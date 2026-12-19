import { requireAdmin } from "@/lib/admin-auth";
import { AdminShell, AdminPageHeading } from "@/components/admin/AdminShell";
import VotingControl from "@/components/admin/VotingControl";
import { getVoteDesign } from "@/lib/vote-design";
import { adminVotingAction, saveVoteDesign } from "./actions";
import RefreshStatus from "@/app/vote/RefreshStatus";
import "@/app/backstage/backstage.css";
export const dynamic = "force-dynamic";
export default async function Live({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const admin = await requireAdmin(),
    { error, saved } = await searchParams;
  const design = await getVoteDesign();
  return (
    <AdminShell email={admin.email} active="live">
      <AdminPageHeading
        title="Голосование"
        description="Управление открытием, голосами, отсчётом и публикацией результатов."
      />
      <section className="admin-panel-card vote-design-settings">
        <h2>Оформление страницы голосования</h2>
        <form action={saveVoteDesign.bind(null, false)} className="admin-form-grid">
          <label className="admin-field"><span>Фон</span><select name="background" defaultValue={design.background}><option value="site">Как на сайте</option><option value="soft">Мягкий градиент</option><option value="plain">Однотонный</option></select></label>
          <label className="admin-field"><span>Акцент</span><select name="accent" defaultValue={design.accent}><option value="site">Цвет сайта</option><option value="violet">Фиолетовый</option><option value="rose">Розовый</option><option value="blue">Синий</option></select></label>
          <label className="admin-field"><span>Номера</span><select name="layout" defaultValue={design.layout}><option value="cards">Карточки</option><option value="list">Компактный список</option></select></label>
          <label className="admin-field"><span>Заголовок</span><select name="titleSize" defaultValue={design.titleSize}><option value="compact">Компактный</option><option value="large">Крупный</option></select></label>
          <div className="voting-button-row"><button className="admin-primary-button">Сохранить дизайн</button><button formAction={saveVoteDesign.bind(null, true)} className="admin-secondary-button">Вернуть стандартный</button></div>
        </form>
      </section>
      <RefreshStatus />
      <VotingControl action={adminVotingAction} error={error} saved={saved} />
    </AdminShell>
  );
}
