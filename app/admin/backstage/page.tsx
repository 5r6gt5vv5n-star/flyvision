import Music from "@/app/backstage/Music";
import { LIBRARY_ID, inShowOrder, initialShowPlan, SHOW_PLAN_KEY, showPlanSchema } from "@/lib/show-plan";
import ConcertReadiness from "@/components/ConcertReadiness";
import { getConcertReadiness } from "@/lib/concert-readiness";
import LinkArrow from "@/components/LinkArrow";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { lookup } from "@/lib/backstage";
import argon2 from "argon2";
import { AdminShell, AdminPageHeading } from "@/components/admin/AdminShell";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import RoomManager,{saveRole} from "./RoomManager";
import {roleKey} from "@/lib/rooms";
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
      passwordHash: await argon2.hash(password),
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
}
async function moderate(f: FormData) {
  "use server";
  await requireAdmin();
  await prisma.teamMessage.updateMany({
    where: { id: String(f.get("id")), deletedAt: null },
    data: { text: "", deletedAt: new Date() },
  });
  revalidatePath("/admin/backstage");
}
function SlotCard({ number, slot, role }: { number: number; slot?: BackstageSlot; role?:string }) {
  const used = !!(slot?.lastLoginAt || slot?.nickname);
  return (
    <section className="admin-panel-card">
      <h3>
        Слот {number} · {slot?.nickname || "Свободен"}
      </h3>
      <p>
        {used ? "Вход выполнен" : "Пароль ещё не введён"} ·{" "}
        {slot?.enabled ? "Активен" : "Отключён"}
      </p>
      {slot?.lastLoginAt && (
        <small>Последний вход {slot.lastLoginAt.toLocaleString("ru-RU")}</small>
      )}
      <form action={slotAction.bind(null, "password")}>
        <input type="hidden" name="number" value={number} />
        <label className="admin-field">
          <span>Новый уникальный пароль</span>
          <input
            name="password"
            type="password"
            placeholder="16+ символов"
            minLength={16}
          />
        </label>
        <div className="voting-button-row">
          <button>Выдать / сменить</button>
          {slot?.enabled ? (
            <button
              formAction={slotAction.bind(null, "disable")}
              formNoValidate
            >
              Отключить
            </button>
          ) : (
            slot?.passwordHash && (
              <button
                formAction={slotAction.bind(null, "enable")}
                formNoValidate
              >
                Включить
              </button>
            )
          )}
        </div>
      </form>
      <form action={saveRole.bind(null,number)}><label className="admin-field"><span>Роль в команде</span><input name="role" defaultValue={role??""} placeholder="Например: танцор, костюмер" maxLength={120}/></label><button>Сохранить роль</button></form>
      {slot && (
        <form action={slotAction.bind(null, "permissions")}>
          <input type="hidden" name="number" value={number} />
          <label className="admin-field admin-field--check">
            <input
              type="checkbox"
              name="canManageVoting"
              defaultChecked={slot.canManageVoting}
            />
            <span>Управление голосованием</span>
          </label>
          <button>Сохранить права</button>
        </form>
      )}
    </section>
  );
}
export default async function AdminBackstage() {
  const admin = await requireAdmin();
  const [slots, rows, messages, announcement, setting] = await Promise.all([
    prisma.backstageSlot.findMany({
      where: { number: { gt: 0 } },
      orderBy: { number: "asc" },
    }),
    prisma.backstageAct.findMany({ where: { deletedAt: null },include:{materials:{select:{id:true,name:true,bytes:true,mediaType:true},orderBy:{name:"asc"}}} }),
    prisma.teamMessage.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.siteSetting.findUnique({ where: { key: "backstage.announcement" } }),
    prisma.siteSetting.findUnique({where:{key:SHOW_PLAN_KEY}}),
  ]);
  const plan=showPlanSchema.parse(setting?.value??initialShowPlan());
  const acts=inShowOrder(rows.filter(a=>a.id!==LIBRARY_ID),plan);
  const roleSettings=await prisma.siteSetting.findMany({where:{key:{startsWith:"private:backstage-role:"}}});
  const roles=Object.fromEntries(roleSettings.map(r=>[r.key,typeof r.value==="string"?r.value:""]));
  const cards = Array.from({ length: 50 }, (_, i) => ({
    number: i + 1,
    slot: slots.find((s) => s.number === i + 1),
  }));
  const entered = cards
    .filter(({ slot }) => slot?.lastLoginAt || slot?.nickname)
    .sort(
      (a, b) =>
        (b.slot?.lastLoginAt?.getTime() ?? 0) -
          (a.slot?.lastLoginAt?.getTime() ?? 0) || a.number - b.number,
    );
  const notEntered = cards.filter(
    ({ slot }) => !slot?.lastLoginAt && !slot?.nickname,
  );
  return (
    <AdminShell email={admin.email} active="backstage">
      <AdminPageHeading
        title="Backstage"
        description="Доступы команды, объявления и модерация."
      />
      <section className="admin-panel-card">
        <h2>Программа концерта</h2>
        <div className="voting-button-row">
          <Link className="admin-primary-button" href="/admin/show?edit=1">Порядок номеров и артисты <LinkArrow/></Link>
          <Link className="admin-secondary-button" href="/backstage?section=acts">Готовность и материалы</Link>
        </div>
        <details id="music" className="backstage-add">
          <summary>Музыка концерта</summary>
          <Music admin acts={[...acts.filter(a=>!a.archived),...rows.filter(a=>a.id===LIBRARY_ID)]}/>
        </details>
      </section>
      <ConcertReadiness data={await getConcertReadiness()} editable configure />
      <RoomManager acts={acts} slots={slots}/>
      <section className="admin-panel-card">
        <h2>Общее объявление</h2>
        <form action={announce}>
          <label className="admin-field">
            <textarea
              name="text"
              defaultValue={
                typeof announcement?.value === "string"
                  ? announcement.value
                  : ""
              }
            />
          </label>
          <button className="admin-primary-button">Сохранить объявление</button>
        </form>
      </section>
      <section className="admin-panel-card">
        <h2>Концертные номера</h2>
        <p>
          {acts.filter((a) => !a.archived).length} в работе ·{" "}
          {acts.filter((a) => a.archived).length} в архиве
        </p>
        <Link className="admin-primary-button" href="/backstage?section=acts">
          Управлять номерами <LinkArrow/>
        </Link>
      </section>
      <section className="admin-panel-card">
        <h2>Модерация чата</h2>
        {messages.length ? (
          messages.map((m) => (
            <form action={moderate} className="voting-button-row" key={m.id}>
              <input type="hidden" name="id" value={m.id} />
              <span>
                {m.author}: {m.text}
              </span>
              <button>Удалить</button>
            </form>
          ))
        ) : (
          <p>Сообщений пока нет.</p>
        )}
      </section>
      <div className="backstage-stat-grid">
        <div className="admin-panel-card backstage-stat">
          <span>Ввели пароль</span>
          <strong>{entered.length}</strong>
        </div>
        <div className="admin-panel-card backstage-stat">
          <span>Ещё не вошли</span>
          <strong>{notEntered.length}</strong>
        </div>
        <div className="admin-panel-card backstage-stat">
          <span>Активных доступов</span>
          <strong>{slots.filter((s) => s.enabled).length}</strong>
        </div>
      </div>
      <h2>Ввели пароль ({entered.length})</h2>
      <div className="backstage-slot-status">
        {entered.map((c) => (
          <SlotCard key={c.number} {...c} role={roles[roleKey(c.number)]} />
        ))}
      </div>
      <h2>Ещё не вошли ({notEntered.length})</h2>
      <div className="backstage-slot-status">
        {notEntered.map((c) => (
          <SlotCard key={c.number} {...c} role={roles[roleKey(c.number)]} />
        ))}
      </div>
    </AdminShell>
  );
}
