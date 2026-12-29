"use client";
import { useState } from "react";
import { uploadFile } from "@/lib/upload-file";
import { useRouter } from "next/navigation";

export type Material = {
  id: string;
  name: string;
  bytes: number;
  mediaType: string;
};
export type MusicAct = {
  countryCode: string | null;
  id: string;
  title: string;
  song: string;
  materials: Material[];
};
export function Player({ item }: { item: Material }) {
  const [error, setError] = useState(false);
  return (
    <>
      <audio
        controls
        preload="none"
        aria-label={item.name}
        src={`/api/backstage/material/${item.id}?play`}
        onError={() => setError(true)}
        onPlay={(event) => {
          setError(false);
          document.querySelectorAll("audio").forEach((audio) => {
            if (audio !== event.currentTarget) audio.pause();
          });
        }}
      />
      {error && (
        <small role="alert">
          Не удалось воспроизвести. Проверьте доступ или скачайте файл.
        </small>
      )}
    </>
  );
}

export default function Materials({
  actId,
  items,
  archived,
  grouped = false,
  audioOnly = false,
  targets,
}: {
  actId: string;
  items: Material[];
  archived: boolean;
  grouped?: boolean;
  audioOnly?: boolean;
  targets?: { id: string; title: string }[];
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function send(form: HTMLFormElement) {
    setBusy(true);
    setMessage("");
    try {
      const files = new FormData(form).getAll("file");
      for (const [i, file] of files.entries()) {
        if (!(file instanceof File) || !file.size) throw Error("Выберите файл");
        setMessage(`Загрузка ${i + 1} из ${files.length} · ${file.name}`);
        await uploadFile("/api/backstage/material", file, actId);
      }
      form.reset();
      setMessage("Загрузка завершена");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ошибка загрузки");
    } finally {
      router.refresh();
      setBusy(false);
    }
  }
  async function change(item: Material, destination?: string) {
    const target = targets?.find((t) => t.id === destination);
    if (
      !confirm(
        target
          ? `Перенести «${item.name}» в «${target.title}»? Доступ к файлу изменится вместе с номером.`
          : `Удалить «${item.name}»?`,
      )
    )
      return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(
        "/api/backstage/material/" + encodeURIComponent(item.id),
        target
          ? {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ actId: target.id }),
            }
          : { method: "DELETE" },
      );
      if (!response.ok) throw Error("Не удалось изменить материал");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  }
  const category = (item: Material) =>
    item.mediaType.startsWith("audio/")
      ? "Музыка"
      : item.mediaType.startsWith("video/")
        ? "Видео"
        : item.mediaType.startsWith("image/")
          ? "Костюмы и фото"
          : "Документы";
  const groups = grouped
    ? ["Музыка", "Видео", "Костюмы и фото", "Документы"].map((name) => ({
        name,
        items: items.filter((i) => category(i) === name),
      }))
    : [{ name: "", items }];
  const audio = "audio/mpeg,audio/wav,audio/x-wav,audio/mp4,.wav,.m4a,.mp3";
  return (
    <div className="backstage-materials">
      {!audioOnly && <h3>Материалы</h3>}
      {groups.map((group) => (
        <section key={group.name}>
          {group.name && <h4>{group.name}</h4>}
          {group.items.length === 0 && <p>Материалов пока нет.</p>}
          {group.items.map((item) => (
            <div key={item.id} className="bs-track">
              <a href={"/api/backstage/material/" + item.id} download>
                {item.name} ↓
              </a>
              <span>{(item.bytes / 1024 / 1024).toFixed(1)} МБ</span>
              {!archived && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => change(item)}
                >
                  Удалить
                </button>
              )}
              {targets && (
                <select
                  value=""
                  aria-label={"Перенести " + item.name}
                  disabled={busy}
                  onChange={(e) => {
                    if (e.target.value) void change(item, e.target.value);
                  }}
                >
                  <option value="">Перенести в…</option>
                  {targets
                    .filter((t) => t.id !== actId)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                </select>
              )}
              {category(item) === "Музыка" && <Player item={item} />}
            </div>
          ))}
        </section>
      ))}
      {!archived && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(e.currentTarget);
          }}
        >
          <label>
            {audioOnly ? "Добавить музыку" : "Добавить материалы"} · {audioOnly ? "до 100 МБ" : "фото до 5 МБ, остальное до 100 МБ"}
            на файл
            <input
              type="file"
              name="file"
              required
              multiple
              accept={
                audioOnly
                  ? audio
                  : audio +
                    ",image/jpeg,image/png,image/webp,video/mp4,video/quicktime,application/pdf,.docx,.pptx"
              }
            />
          </label>
          <button disabled={busy}>{busy ? "Загрузка…" : "Загрузить"}</button>
        </form>
      )}
      {message && <p role="status">{message}</p>}
    </div>
  );
}
