import { requireAdmin } from "@/lib/admin-auth";
import { AdminShell, AdminPageHeading } from "@/components/admin/AdminShell";
import VotingControl from "@/components/admin/VotingControl";
import { adminVotingAction } from "./actions";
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
  return (
    <AdminShell email={admin.email} active="live">
      <AdminPageHeading
        title="Голосование"
        description="Управление открытием, голосами, отсчётом и публикацией результатов."
      />
      <RefreshStatus />
      <VotingControl action={adminVotingAction} error={error} saved={saved} />
    </AdminShell>
  );
}
