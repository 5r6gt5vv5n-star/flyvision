import "@/components/admin/signin.css";
import LinkArrow from "@/components/LinkArrow";
import { loginAction } from "@/app/admin/actions";
import { adminEnvironmentReady } from "@/lib/admin-env";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const configured = adminEnvironmentReady();
  const message = error === "invalid"
    ? "Не удалось войти. Проверьте пароль."
    : error === "setup"
      ? "Не удалось подключиться. Проверьте настройки базы данных и секрет сессии."
      : "";

  return (
    <main className="admin-login-screen">
      <section className="admin-login-card">
        <a href="/" className="admin-login-brand"><img src="/images/flyvision-header-logo.png" alt="Flyvision" /></a>
        <p className="admin-eyebrow">Flyvision · Админка</p>
        <h1>Вход в панель</h1>
        <p className="admin-login-intro">Войдите, чтобы управлять сайтом и концертом.</p>
        {!configured ? (
          <div className="admin-setup-note">
            <strong>Нужна первичная настройка</strong>
            <p>Добавьте в локальный <code>.env</code> адрес PostgreSQL и секрет сессии, затем создайте первого администратора командой <code>npm run admin:create</code>.</p>
            <a href="/">Вернуться на сайт <span><LinkArrow/></span></a>
          </div>
        ) : (
          <form action={loginAction} className="admin-login-form">
            {message && <p className="admin-login-error" role="alert">{message}</p>}
            
            <label className="admin-field"><span>Пароль</span><input name="password" type="password" autoComplete="current-password" required /></label>
            <button type="submit" className="admin-primary-button">Войти в панель <span>→</span></button>
          </form>
        )}
        <p className="admin-login-foot"><a className="signin-link" href="/backstage">Вход в Backstage для команды →</a></p>
      </section>
    </main>
  );
}
