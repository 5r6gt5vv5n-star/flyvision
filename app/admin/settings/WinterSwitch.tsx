"use client";
import { useOptimistic, useState, useTransition } from "react";
import "./winter-switch.css";

export default function WinterSwitch({
  initial,
  save,
}: {
  initial: boolean;
  save: (enabled: boolean) => Promise<void>;
}) {
  const [enabled, setEnabled] = useOptimistic(initial);
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);

  function toggle() {
    if (pending) return;
    const next = !enabled;
    setError(false);
    start(async () => {
      setEnabled(next);
      try {
        await save(next);
      } catch {
        setError(true);
      }
    });
  }

  return (
    <section id="design" className="admin-panel-card winter-setting" data-enabled={enabled}>
      <div className="winter-copy">
        <svg className="winter-icon" aria-hidden="true" viewBox="0 0 24 24"
          fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {[0, 60, 120, 180, 240, 300].map(angle => (
            <path key={angle} transform={`rotate(${angle} 12 12)`} d="M12 12V2M9.6 4.3 12 6.7l2.4-2.4" />
          ))}
        </svg>
        <div>
          <h2 id="winter-label">Новогоднее оформление</h2>
          <p id="winter-description">Гирлянды, лёгкий снег и поздравление на сайте</p>
        </div>
      </div>
      <div className="winter-control">
        <span role="status">
          {pending ? "Сохраняю…" : enabled ? "Включено" : "Выключено"}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-labelledby="winter-label"
          aria-describedby="winter-description"
          aria-disabled={pending}
          onClick={toggle}
        >
          <span className="winter-track" aria-hidden="true" />
        </button>
      </div>
      {error && (
        <p role="alert">Не удалось сохранить оформление. Попробуйте ещё раз.</p>
      )}
    </section>
  );
}
