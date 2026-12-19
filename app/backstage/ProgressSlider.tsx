"use client";
import { useEffect, useState, useTransition } from "react";
import { progress } from "./actions";

export default function ProgressSlider({
  id,
  field,
  label,
  initial,
  disabled,
}: {
  id: string;
  field: string;
  label: string;
  initial: number;
  disabled: boolean;
}) {
  const [value, setValue] = useState(initial);
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    setValue(initial);
  }, [initial]);
  return (
    <form
      className="backstage-slider"
      action={(data) =>
        startTransition(async () => {
          await progress(data);
        })
      }
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="field" value={field} />
      <label>
        <span>
          {label} <strong>{value}%</strong>
        </span>
        <input
          type="range"
          name="value"
          min={0}
          max={100}
          step={1}
          value={value}
          onChange={(event) => setValue(Number(event.target.value))}
          disabled={disabled || pending}
        />
      </label>
      {!disabled && (
        <button
          className="admin-secondary-button"
          disabled={pending || value === initial}
        >
          {pending ? "Сохранение…" : "Сохранить"}
        </button>
      )}
    </form>
  );
}
