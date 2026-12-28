import { redirect } from "next/navigation";
import LinkArrow from "@/components/LinkArrow";
import Link from "next/link";
import { getRooms, roomKey, roleKey } from "@/lib/rooms";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { revalidatePath } from "next/cache";
import type { BackstageSlot, BackstageAct } from "@prisma/client";
async function saveRoom(id: string, enabled: boolean, form: FormData) {
  "use server";
  await requireAdmin();
  if (!(await prisma.backstageAct.findFirst({ where: { id, deletedAt: null, archived: false } }))) return;
  const name = String(form.get("name") ?? "")
    .trim()
    .slice(0, 120);
  if (!name) return;
  const members = [
    ...new Set(
      form
        .getAll("member")
        .map(Number)
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= 50),
    ),
  ];
  const value = { name, members, enabled };
  await prisma.siteSetting.upsert({
    where: { key: roomKey(id) },
    create: { key: roomKey(id), value },
    update: { value },
  });
  revalidatePath("/admin/backstage");
  revalidatePath("/backstage");
  redirect("/admin/backstage?tab=rooms&saved=room");
}
export async function saveRole(number: number, form: FormData) {
  "use server";
  await requireAdmin();
  if (!Number.isInteger(number) || number < 1 || number > 50) return;
  const value = String(form.get("role") ?? "")
    .trim()
    .slice(0, 120);
  await prisma.siteSetting.upsert({
    where: { key: roleKey(number) },
    create: { key: roleKey(number), value },
    update: { value },
  });
  revalidatePath("/admin/backstage");
  revalidatePath("/backstage");
  redirect("/admin/backstage?saved=role");
}
export default async function RoomManager({ acts, slots }: { acts: BackstageAct[]; slots: BackstageSlot[] }) {
  const rooms = await getRooms();
  return (
    <section className="admin-panel-card">
      <h2>Комнаты номеров</h2>
      <p>
        Выберите номер и отметьте участников команды. После создания комнаты доступ к номеру останется у выбранных
        участников и организатора.
      </p>
      {!acts.some((a) => !a.archived) && <p>Сначала добавьте концертный номер в Backstage.</p>}
      {acts
        .filter((a) => !a.archived)
        .map((a) => {
          const room = rooms[a.id];
          return (
            <details key={a.id} className="admin-record">
              <summary>
                <span className="admin-record-title">
                  <strong>{a.title}</strong>
                  <small>{a.song}</small>
                </span>
                <span>{room?.enabled ? `Комната · ${room.members.length} чел.` : "Создать комнату"}</span>
              </summary>
              <form action={saveRoom.bind(null, a.id, true)} className="admin-record-body">
                <label className="admin-field">
                  <span>Название комнаты</span>
                  <input name="name" defaultValue={room?.name ?? a.title} required maxLength={120} />
                </label>
                <div className="room-members">
                  {!slots.length && <Link href="/admin/backstage">Сначала выдайте доступ команде →</Link>}
                  {slots.map((s) => (
                    <label key={s.number}>
                      <input
                        type="checkbox"
                        name="member"
                        value={s.number}
                        defaultChecked={room?.members.includes(s.number) ?? false}
                      />
                      {s.nickname || `Место ${s.number}`}
                    </label>
                  ))}
                </div>
                <div className="voting-button-row">
                  <button className="admin-primary-button">
                    {room?.enabled ? "Сохранить комнату и состав" : "Создать комнату"}
                  </button>
                  {room?.enabled && (
                    <>
                      <button className="admin-secondary-button" formAction={saveRoom.bind(null, a.id, false)}>
                        Закрыть комнату
                      </button>
                      <Link href={`/backstage?section=rooms&room=${a.id}`}>
                        Открыть комнату <LinkArrow />
                      </Link>
                    </>
                  )}
                </div>
              </form>
            </details>
          );
        })}
    </section>
  );
}
