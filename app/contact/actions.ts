"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

export async function sendContactMessageAction(form: FormData) {
  if (String(form.get("website") ?? "").trim()) redirect("/contact?sent=1");
  const name = String(form.get("name") ?? "").trim().slice(0, 120);
  const email = String(form.get("email") ?? "").trim().slice(0, 240);
  const subject = String(form.get("subject") ?? "").trim().slice(0, 180);
  const message = String(form.get("message") ?? "").trim().slice(0, 8000);
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || !message) redirect("/contact?error=fields");
  await prisma.contactMessage.create({ data: { name, email, subject: subject || null, message } });
  revalidatePath("/admin/inbox");
  redirect("/contact?sent=1");
}
