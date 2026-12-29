// Only return fixed messages. No raw environment values go to the dashboard.
export function storageStatus(env: Record<string, string | undefined>) {
  const values = [env.AWS_ENDPOINT_URL_S3, env.AWS_REGION, env.AWS_ACCESS_KEY_ID, env.AWS_SECRET_ACCESS_KEY];
  if (!values.some(Boolean)) return env.VERCEL === "1"
    ? "Облачное хранилище не настроено. На Vercel локальные файлы не сохранятся между запусками."
    : "Используется локальное хранилище.";
  if (!values.every(v => v?.trim())) return "Заполнены не все настройки облачного хранилища.";
  try {
    const url = new URL(env.AWS_ENDPOINT_URL_S3 ?? "");
    if (url.protocol !== "https:" || url.username || url.password) return "Проверьте HTTPS и адрес хранилища.";
  } catch {
    return "Проверьте адрес хранилища.";
  }
  return "Для S3 заданы адрес HTTPS и параметры доступа. Права на файлы проверяются отдельно.";
}

export function backupStatus(last: Date | null, now: number) {
  if (!last) return "В журнале Flyvision пока нет записей о копировании.";
  const age = now - last.getTime();
  if (age < 0 || !Number.isFinite(age)) return "Проверьте дату последней записи.";
  const date = last.toLocaleString("ru-RU", {timeZone:"Europe/Moscow", dateStyle:"medium", timeStyle:"short"});
  return "Последняя запись в журнале · " + date + " МСК." +
    (age >= 7 * 86400000 ? " Прошло 7 дней или больше. Проверьте расписание копирования." : "");
}
