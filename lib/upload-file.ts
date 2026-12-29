const allowedImages = new Set(["image/jpeg", "image/png", "image/webp"]);
const directLimit = 3_500_000;

async function responseData(response: Response) {
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw Error(result?.error || `Ошибка загрузки (${response.status})`);
  return result;
}

async function preparePhoto(file: File): Promise<File> {
  if (allowedImages.has(file.type) && file.size <= directLimit) return file;
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    let scale = Math.min(1, 2600 / Math.max(image.naturalWidth, image.naturalHeight));
    for (let attempt = 0; attempt < 5; attempt++) {
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw Error("Не удалось подготовить фотографию.");
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      // WebP preserves transparency and keeps the upload below the request limit.
      let blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", 0.88));
      if (!blob || blob.type !== "image/webp") {
        blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, file.type === "image/png" ? "image/png" : "image/jpeg", 0.88));
      }
      if (blob && allowedImages.has(blob.type) && blob.size <= directLimit) {
        const extension = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
        return new File([blob], file.name.replace(/\.[^.]*$/, "") + "." + extension, { type: blob.type });
      }
      scale *= 0.72;
    }
    throw Error("Не удалось уменьшить фотографию до допустимого размера.");
  } catch (error) {
    if (allowedImages.has(file.type) && file.size <= 5 * 1024 * 1024) return file;
    throw Error("Не удалось открыть фото. Выберите JPG, PNG или WebP.");
  } finally { URL.revokeObjectURL(url); }
}

export async function uploadFile(endpoint: string, original: File, actId?: string) {
  const photo = endpoint === "/api/admin/media";
  const file = photo ? await preparePhoto(original) : original;
  if (file.name.length > 200) throw Error("Сократите имя файла до 200 символов.");
  if (allowedImages.has(file.type) && file.size > 5 * 1024 * 1024) throw Error("Фото должно быть до 5 МБ.");
  const multipart = async () => {
    const form = new FormData();
    form.append("file", file);
    if (actId) form.append("actId", actId);
    return responseData(await fetch(endpoint, { method: "POST", body: form }));
  };
  // Photos use the site's own upload endpoint. This avoids browser-specific
  // failures with cross-origin, presigned PUT requests.
  if (file.size <= directLimit) return multipart();
  const fields = { name: file.name.slice(0, 200), mimeType: file.type, bytes: file.size, actId };
  const send = async (body: object) => responseData(await fetch(endpoint, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  }));
  const prepared = await send({ mode: "prepare", ...fields });
  if (prepared.local) return multipart();
  const put = await fetch(prepared.url, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
  if (!put.ok) throw Error("Не удалось загрузить файл в облачное хранилище");
  return send({ mode: "complete", token: prepared.token });
}
