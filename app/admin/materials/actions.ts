"use server";
import { publishVisualChanges } from "@/app/admin/site/actions";
import { redirect } from "next/navigation";

export async function uploadMissingMaterial(form: FormData) {
  const id = String(form.get("id") ?? ""),
    value = String(form.get("image") ?? "").trim();
  if (!id || !value)
    redirect(
      "/admin/materials?error=" + encodeURIComponent("Выберите фотографию."),
    );
  const expected =
    form.get("hasValue") === "1" ? String(form.get("expected") ?? "") : null;
  const result = await publishVisualChanges([{ id, value, expected }]);
  redirect(
    "/admin/materials?" +
      (result.ok ? "saved=1" : "error=" + encodeURIComponent(result.error)),
  );
}
