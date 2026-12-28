"use client";
import { type CSSProperties, useEffect, useState, useTransition } from "react";
import { progress, concertProgress } from "./actions";

export default function ProgressSlider({
  id,
  field,
  label,
  initial,
  disabled,
  concert = false,
  color,
  description,
}: {
  id: string;
  field: string;
  label: string;
  initial: number;
  disabled: boolean;
  concert?: boolean;
  color?: string;
  description?: string;
}) {
  const [value, setValue] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const locked = disabled || pending || !editing;
  useEffect(() => {
    setEditing(false);
    setValue(initial);
    setFailed(false);
  }, [id, field, initial, disabled]);
  return (
    <form
      className="backstage-slider"
      data-field={field}
      data-dirty={value !== initial}
      data-complete={value === 100}
      style={
        {
          "--level": value + "%",
          ...(color ? { "--tint": value === 100 ? "#76e3bd" : color } : {}),
        } as CSSProperties
      }
      action={(data) => {
        if (locked || value === initial) return;
        startTransition(async () => {
          try {
            const saved = await (concert ? concertProgress(data) : progress(data));
            setFailed(!saved);
            if (saved) setEditing(false);
          } catch {
            setFailed(true);
          }
        });
      }}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="field" value={field} />
      <label>
        <span>
          {label} <strong>{value}%</strong>
        </span>
        <input
          type="range"
          aria-label={label}
          aria-valuetext={value + "%"}
          name="value"
          min={0}
          max={100}
          step={1}
          value={value}
          onChange={(event) => {
            setFailed(false);
            setValue(Number(event.target.value));
          }}
          disabled={locked}
        />
      </label>
      {description && <p className="readiness-description">{description}</p>}
      <div className="slider-status">
        <small aria-live="polite">
          {value !== initial
            ? "Нужно сохранить"
            : value === 100
              ? "Готово"
              : value === 0
                ? "Ещё не начато"
                : "В работе"}
        </small>
        {!disabled && !editing && (
          <button className="admin-secondary-button slider-edit" type="button" onClick={() => setEditing(true)}>
            Изменить
          </button>
        )}
      </div>
      {failed && <small role="alert">Не удалось сохранить. Обновите страницу или повторите попытку.</small>}
      {!disabled && editing && (
        <div className="slider-actions">
          <button
            type="button"
            className="admin-secondary-button"
            disabled={pending}
            onClick={() => {
              setEditing(false);
              setValue(initial);
              setFailed(false);
            }}
          >
            Отменить
          </button>
          <button type="submit" className="admin-secondary-button" disabled={locked || value === initial}>
            {pending ? "Сохранение…" : "Сохранить"}
          </button>
        </div>
      )}
    </form>
  );
}
