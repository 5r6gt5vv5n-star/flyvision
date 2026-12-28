"use client";
import { useState, useTransition } from "react";
import "./winter-switch.css";

export default function WinterSwitch({
  initial,
  save,
}: {
  initial: boolean;
  save: (enabled: boolean) => Promise<void>;
}) {
  const [enabled, setEnabled] = useState(initial);
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);
  return (
    <section id="design" className="admin-panel-card winter-setting">
      <div>
        <h2 id="winter-label">Новогоднее оформление</h2>
        <p>Гирлянда и лёгкий снег на публичных страницах сайта.</p>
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
          disabled={pending}
          onClick={() => {
            setError(false);
            setEnabled(!enabled);
            start(async () => {
              try {
                await save(!enabled);
              } catch {
                setEnabled(enabled);
                setError(true);
              }
            });
          }}
        >
          <span aria-hidden="true" />
        </button>
      </div>
      {error && (
        <p role="alert">Не удалось сохранить оформление. Попробуйте ещё раз.</p>
      )}
    </section>
  );
}
