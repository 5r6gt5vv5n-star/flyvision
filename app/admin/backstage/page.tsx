import RecordList from "@/components/admin/RecordList";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { redirect } from "next/navigation";
import Music from "@/app/backstage/Music";
import { LIBRARY_ID, inShowOrder, initialShowPlan, SHOW_PLAN_KEY, showPlanSchema } from "@/lib/show-plan";
import ConcertReadiness from "@/components/ConcertReadiness";
import { getConcertReadiness } from "@/lib/concert-readiness";
import LinkArrow from "@/components/LinkArrow";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { lookup } from "@/lib/backstage";
import argon2 from "argon2";
import { AdminShell, AdminPageHeading, AdminNotice } from "@/components/admin/AdminShell";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import RoomManager, { saveRole } from "./RoomManager";
import { roleKey } from "@/lib/rooms";
import type { BackstageSlot } from "@prisma/client";
import "@/app/backstage/backstage.css";

async function slotAction(action: string, f: FormData) {
  "use server";
  await requireAdmin();
  const number = Number(f.get("number"));
  if (!Number.isInteger(number) || number < 1 || number > 50) return;
  if (action === "password") {
    const password = String(f.get("password") || "");
    if (password.length < 16 || password.length > 200) return;
    const data = {
      passwordHash: await argon2.hash(password, { type: argon2.argon2id }),
      lookupHash: lookup(password),
      enabled: true,
    };
    await prisma.backstageSlot.upsert({
      where: { number },
      create: { number, ...data },
      update: { ...data, version: { increment: 1 } },
    });
  } else if (action === "disable")
    await prisma.backstageSlot.updateMany({
      where: { number },
      data: { enabled: false, version: { increment: 1 } },
    });
  else if (action === "enable")
    await prisma.backstageSlot.updateMany({
      where: { number, passwordHash: { not: null } },
      data: { enabled: true, version: { increment: 1 } },
    });
  else if (action === "permissions")
    await prisma.backstageSlot.updateMany({
      where: { number },
      data: { canManageVoting: f.get("canManageVoting") === "on" },
    });
  revalidatePath("/admin/backstage");
  revalidatePath("/backstage");
  redirect("/admin/backstage?saved=team");
}
async function announce(f: FormData) {
  "use server";
  await requireAdmin();
  const value = String(f.get("text") || "").slice(0, 2000);
  await prisma.siteSetting.upsert({
    where: { key: "backstage.announcement" },
    create: { key: "backstage.announcement", value },
    update: { value },
  });
  revalidatePath("/admin/backstage");
  revalidatePath("/backstage");
  redirect("/admin/backstage?tab=announcement&saved=notice");
}
async function moderate(f: FormData) {
  "use server";
  await requireAdmin();
  if (f.get("removeNotice") === "yes") {
    await prisma.teamMessage.deleteMany({ where: { id: String(f.get("id")), deletedAt: { not: null } } });
  } else
    await prisma.teamMessage.updateMany({
      where: { id: String(f.get("id")), deletedAt: null },
      data: { text: "", deletedAt: new Date() },
    });
  revalidatePath("/admin/backstage");
}
function SlotCard({ number, slot, role }: { number: number; slot?: BackstageSlot; role?: string }) {
  const used = !!(slot?.lastLoginAt || slot?.nickname);
  return (
    <details className="admin-record team-record">
      <summary>
        <span className="team-index">{String(number).padStart(2, "0")}</span>
        <span className="admin-record-title">
          <strong>{slot?.nickname || "Место " + number}</strong>
          <small>
            {[
              role,
              used ? "Вход выполнен" : slot?.passwordHash ? "Ожидает входа" : "Нет пароля",
              slot?.canManageVoting ? "Голосование" : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
        </span>
        <span className={slot?.enabled ? "admin-pill admin-pill--unread" : "admin-pill"}>
          {slot?.enabled ? "Активен" : slot?.passwordHash ? "Отключён" : "Свободно"}
        </span>
      </summary>
      <div className="admin-record-body">
        {slot?.lastLoginAt && <small>Последний вход {slot.lastLoginAt.toLocaleString("ru-RU")}</small>}
        <form action={slotAction.bind(null, "password")}>
          <input type="hidden" name="number" value={number} />
          <label className="admin-field">
            <span>{slot?.passwordHash ? "Новый пароль" : "Пароль для входа в Backstage"}</span>
            <input
              name="password"
              type="password"
              placeholder="От 16 символов"
              required
              autoComplete="new-password"
              minLength={16}
            />
          </label>
          <div className="voting-button-row">
            <button className="admin-primary-button">
              {slot?.passwordHash ? "Сменить пароль" : "Выдать доступ"}
            </button>
            {slot?.enabled ? (
              <button formAction={slotAction.bind(null, "disable")} formNoValidate>
                Отключить
              </button>
            ) : (
              slot?.passwordHash && (
                <button formAction={slotAction.bind(null, "enable")} formNoValidate>
                  Включить
                </button>
              )
            )}
          </div>
        </form>
        <form action={saveRole.bind(null, number)}>
          <label className="admin-field">
            <span>Роль в команде</span>
            <input
              name="role"
              defaultValue={role ?? ""}
              placeholder="Например: танцор, костюмер"
              maxLength={120}
            />
          </label>
          <button className="admin-secondary-button">Сохранить роль</button>
        </form>
        {slot?.passwordHash && (
          <form action={slotAction.bind(null, "permissions")}>
            <input type="hidden" name="number" value={number} />
            <label className="admin-field admin-field--check">
              <input type="checkbox" name="canManageVoting" defaultChecked={slot.canManageVoting} />
              <span>Управление голосованием</span>
            </label>
            <button className="admin-secondary-button">Сохранить права</button>
          </form>
        )}
      </div>
    </details>
  );
}

const tabs = [
  ["team", "Доступ и роли"],
  ["rooms", "Комнаты"],
  ["announcement", "Объявление"],
  ["chat", "Модерация"],
  ["program", "Программа и музыка"],
] as const;
export default async function AdminBackstage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; saved?: string }>;
}) {
  const admin = await requireAdmin();
  const { tab: requested, saved } = await searchParams;
  const tab = tabs.find(([id]) => id === requested)?.[0] ?? "team";
  const [slots, rows, messages, announcement, setting] = await Promise.all([
    prisma.backstageSlot.findMany({
      where: { number: { gt: 0 } },
      orderBy: { number: "asc" },
    }),
    tab === "rooms" || tab === "program"
      ? prisma.backstageAct.findMany({
          where: { deletedAt: null },
          include: {
            materials: {
              select: { id: true, name: true, bytes: true, mediaType: true },
              orderBy: { name: "asc" },
            },
          },
        })
      : [],
    tab === "chat"
      ? prisma.teamMessage.findMany({
          orderBy: { createdAt: "desc" },
          take: 50,
        })
      : [],
    prisma.siteSetting.findUnique({ where: { key: "backstage.announcement" } }),
    prisma.siteSetting.findUnique({ where: { key: SHOW_PLAN_KEY } }),
  ]);
  const plan = showPlanSchema.parse(setting?.value ?? initialShowPlan());
  const acts = inShowOrder(
    rows.filter((a) => a.id !== LIBRARY_ID),
    plan,
  );
  const roleSettings =
    tab !== "team"
      ? []
      : await prisma.siteSetting.findMany({ where: { key: { startsWith: "private:backstage-role:" } } });
  const roles = Object.fromEntries(roleSettings.map((r) => [r.key, typeof r.value === "string" ? r.value : ""]));
  const cards = Array.from({ length: 50 }, (_, i) => ({
    number: i + 1,
    slot: slots.find((s) => s.number === i + 1),
  }));
  const entered = cards
    .filter(({ slot }) => slot?.lastLoginAt || slot?.nickname)
    .sort(
      (a, b) =>
        (b.slot?.lastLoginAt?.getTime() ?? 0) - (a.slot?.lastLoginAt?.getTime() ?? 0) || a.number - b.number,
    );
  const notEntered = cards.filter(({ slot }) => !slot?.lastLoginAt && !slot?.nickname);
  return (
    <AdminShell email={admin.email} active="backstage">
      <AdminPageHeading title="Команда и комнаты" />
      <nav className="work-tabs" aria-label="Управление командой">
        {tabs.map(([id, label]) => (
          <Link
            key={id}
            href={"/admin/backstage?tab=" + id}
            aria-current={tab === id ? "page" : undefined}
            prefetch={false}
          >
            {label}
          </Link>
        ))}
      </nav>
      {saved && <AdminNotice>Изменения сохранены.</AdminNotice>}
      {tab === "team" && (
        <>
          <p className="work-note">
            Активных доступов · {slots.filter((s) => s.enabled).length} из {cards.length}. Выберите человека или
            свободное место.
          </p>
          <RecordList
            limit={12}
            placeholder="Имя, роль или номер места"
            rows={[...entered, ...notEntered].map((c) => {
              const role = roles[roleKey(c.number)];
              return {
                id: String(c.number),
                text: ["Место", String(c.number).padStart(2, "0"), c.slot?.nickname, role].join(" "),
                group: c.slot?.enabled ? "Активные" : c.slot?.passwordHash ? "Отключённые" : "Свободные",
                content: <SlotCard {...c} role={role} />,
              };
            })}
          />
        </>
      )}
      {tab === "program" && (
        <>
          <section className="admin-panel-card">
            <h2>Программа концерта</h2>
            <div className="voting-button-row">
              <Link className="admin-primary-button" href="/admin/show?edit=1">
                Порядок номеров и артисты <LinkArrow />
              </Link>
              <Link className="admin-secondary-button" href="/backstage?section=acts">
                Готовность и материалы
              </Link>
            </div>
            <details id="music" className="backstage-add">
              <summary>Музыка концерта</summary>
              <Music
                admin
                acts={[...acts.filter((a) => !a.archived), ...rows.filter((a) => a.id === LIBRARY_ID)]}
              />
            </details>
          </section>
          <ConcertReadiness data={await getConcertReadiness()} editable configure />
        </>
      )}
      {tab === "rooms" && <RoomManager acts={acts} slots={slots} />}
      {tab === "announcement" && (
        <section className="admin-panel-card">
          <h2>Общее объявление</h2>
          <form action={announce}>
            <label className="admin-field">
              <textarea
                name="text"
                rows={5}
                maxLength={2000}
                aria-label="Объявление для команды"
                placeholder="Его увидит вся команда на главной странице Backstage"
                defaultValue={typeof announcement?.value === "string" ? announcement.value : ""}
              />
            </label>
            <button className="admin-primary-button">Сохранить объявление</button>
          </form>
        </section>
      )}
      {tab === "chat" && (
        <section className="admin-panel-card">
          <h2>Модерация чата</h2>
          {messages.length ? (
            messages.map((m) => (
              <form action={moderate} className="voting-button-row" key={m.id}>
                <input type="hidden" name="id" value={m.id} />
                <span>
                  {m.author} · {m.deletedAt ? <em>Сообщение удалено</em> : m.text}
                </span>
                {m.deletedAt && <input type="hidden" name="removeNotice" value="yes" />}
                <ConfirmSubmitButton
                  className="admin-danger-button"
                  message={
                    m.deletedAt ? "Убрать пометку об удалении у всех?" : "Удалить сообщение из чата команды?"
                  }
                >
                  {m.deletedAt ? "Убрать пометку" : "Удалить"}
                </ConfirmSubmitButton>
              </form>
            ))
          ) : (
            <p>Сообщений пока нет.</p>
          )}
        </section>
      )}
    </AdminShell>
  );
}
