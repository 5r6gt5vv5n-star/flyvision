import manifest from "./photos.generated.json";

const photos: Record<string, { id: string; widths: number[] }> = manifest;

export function photoSources(source: string, sizes: string) {
  const photo = photos[source];
  if (!photo) return;
  const { id, widths } = photo;
  const file = (width: number) => "/photos/" + id + "-" + width + ".webp";
  return {
    sizes,
    srcSet: widths.map(w => file(w) + " " + w + "w").join(", "),
    src: file(widths.find(w => w >= 800) ?? widths[widths.length - 1]),
  };
}

export function backgroundPhoto(source: string) {
  const photo = photos[source];
  return photo ? "var(--photo-" + photo.id + ")" : 'url("' + source.replaceAll('"', "%22") + '")';
}
