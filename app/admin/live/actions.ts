"use server";
import { requireAdmin } from "@/lib/admin-auth";
import { changeVoting } from "@/lib/voting-control";
import { backstageSession, backstageAdmin } from "@/lib/backstage";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function refresh() {
  for (const path of ["/vote", "/", "/admin/live", "/backstage"])
    revalidatePath(path);
}
export async function adminVotingAction(action: string, form: FormData) {
  const admin = await requireAdmin();
  form.set("action", action);
  const error = await changeVoting(form, admin.email);
  refresh();
  redirect(
    "/admin/live" +
      (error ? "?error=" + encodeURIComponent(error) : "?saved=1"),
  );
}
export async function backstageVotingAction(action: string, form: FormData) {
  const slot = await backstageSession();
  if (!slot || (slot.number !== 0 && !slot.canManageVoting))
    redirect("/backstage");
  const admin = slot.number === 0 ? await backstageAdmin() : null;
  form.set("action", action);
  const error = await changeVoting(
    form,
    admin?.email ?? `Backstage ${slot.number} · ${slot.nickname ?? "Команда"}`,
  );
  refresh();
  redirect(
    "/backstage?section=voting" +
      (error ? "&error=" + encodeURIComponent(error) : "&saved=1"),
  );
}
