import RefreshStatus from '@/app/vote/RefreshStatus';
import Link from 'next/link';
import { backstageSession } from '@/lib/backstage';
import { prisma } from '@/lib/prisma';
import { login, logout, nickname, progress, actDetails } from './actions';
import TeamChat from './TeamChat';
import Materials from './Materials';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Backstage', robots: { index: false, follow: false } };
const categories = [['music', 'Песня'], ['dance', 'Танец'], ['costume', 'Костюм'], ['character', 'Образ']] as const;

export default async function Backstage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const session = await backstageSession();
  const { error } = await searchParams;
  if (!session) return (
    <main className="backstage-login">
      <section className="backstage-signin">
        <img src="/images/flyvision-header-logo.png" alt="Flyvision" />
        <h1>Backstage</h1>
        <p>Рабочее пространство команды</p>
        <form action={login}>
          <label>Никнейм при первом входе<input name="nickname" maxLength={40} autoComplete="nickname" /></label>
          <label>Рабочий пароль<input name="password" type="password" required autoComplete="current-password" /></label>
          <button className="fv-button">Войти</button>
          {error && <p role="alert">Проверьте пароль и никнейм.</p>}
        </form>
      </section>
    </main>
  );
  const [acts, announcement] = await Promise.all([
    prisma.backstageAct.findMany({include:{materials:{select:{id:true,name:true,bytes:true}}}}),
    prisma.siteSetting.findUnique({ where: { key: 'backstage.announcement' } }),
  ]);
  const active = acts.filter(act => !act.archived);
  const total = active.length ? Math.round(active.reduce((sum, act) => sum + categories.reduce((n, [key]) => n + act[key], 0), 0) / (active.length * 4)) : 0;
  return (
    <main className="backstage fv-container">
      <RefreshStatus />
      <header className="backstage-heading">
        <div><h1>Backstage</h1><p>Команда Flyvision</p></div>
        <details className="backstage-profile"><summary><span className="backstage-avatar">{session.nickname?.slice(0, 2).toUpperCase() || 'FV'}</span>{session.nickname}</summary>
          {session.number===0?<Link href="/admin">Вернуться в админку</Link>:<><form action={nickname}><input aria-label="Никнейм" name="nickname" defaultValue={session.nickname || ''} /><button>Сохранить</button></form>
          <form action={logout}><button>Выйти</button></form></>}
        </details>
      </header>
      <section className="backstage-overview"><div><span>Готовность шоу</span><strong>{total}%</strong><progress value={total} max={100} /></div><div><span>Номеров в работе</span><strong>{active.length}</strong></div><div><span>Объявления</span><p>{typeof announcement?.value === 'string' ? announcement.value : 'Объявлений пока нет.'}</p></div></section>
      <div className="backstage-columns">
        <section><h2>Подготовка номеров</h2>{acts.length === 0 && <p className="backstage-empty">Номера появятся после добавления организатором.</p>}
          {acts.map(act => <details className="backstage-act" key={act.id}><summary><div><strong>{act.title}</strong><small>{act.country} · {act.song}</small></div><span>{act.archived ? 'Архив' : `${Math.round(categories.reduce((n, [key]) => n + act[key], 0) / 4)}%`}</span></summary>{act.archived?<><p>{act.people}</p><p>{act.description}</p></>:<>
            {([['people','Состав и роли'],['description','Описание']] as const).map(([field,label])=><form action={actDetails} key={field}><input type="hidden" name="id" value={act.id}/><input type="hidden" name="field" value={field}/><label>{label}<textarea name="value" defaultValue={act[field]}/></label><button>Сохранить</button></form>)}</>}
            {categories.map(([key,label])=><form action={progress} key={key}><input type="hidden" name="id" value={act.id}/><input type="hidden" name="field" value={key}/><label><span>{label} · {act[key]}%</span><progress value={act[key]} max={100}/><input type="number" min="0" max="100" name="value" defaultValue={act[key]} disabled={act.archived}/></label>{!act.archived&&<button>Сохранить</button>}</form>)}
            <Materials actId={act.id} archived={act.archived} items={act.materials}/></details>)}
        </section>
        <TeamChat />
      </div>
    </main>
  );
}
