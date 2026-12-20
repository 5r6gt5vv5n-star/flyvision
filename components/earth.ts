import type { Atlas, GlobeStop } from "@/lib/atlas";
export const rad = Math.PI / 180;
export const clamp = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(b, n));
export const wrap = (v: number) => ((((v + 180) % 360) + 360) % 360) - 180;
export type Camera = { lon: number; lat: number; zoom: number };
export const home = (flat: boolean, scope: Atlas["scope"]) => ({
  lat: flat ? 0 : scope === "journey" ? 21 : 46,
  lon: flat ? 0 : scope === "journey" ? 82 : 47,
  zoom: 1,
});
// Inverse orthographic projection. Cache the latitude and lighting of each
// screen pixel so rotation is a longitude offset, even without WebGL.
async function texture(file: string, w: number) {
  const img = new Image();
  img.src = "/atlas/" + file;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = w;
  c.height = w / 2;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, w, w / 2);
  return ctx.getImageData(0, 0, w, w / 2).data;
}
export async function surface(light: boolean) {
  const w = light ? 1024 : 2048;
  const [day, night, cloud] = await Promise.all([
    texture("earth_atmos_2048.jpg", w),
    light ? null : texture("earth_lights_2048.png", w).catch(() => null),
    light ? null : texture("earth_clouds_1024.png", w).catch(() => null),
  ]);
  let last = "",
    image: ImageData,
    uv: Int32Array,
    sun: Float32Array,
    rim: Float32Array;
  return (ctx: CanvasRenderingContext2D, cam: Camera, flat: boolean) => {
    const { width: W, height: H } = ctx.canvas;
    const key = [W, H, cam.lat, cam.zoom, flat].join();
    if (last !== key) {
      last = key;
      const size = W * H;
      if (!image || image.width !== W || image.height !== H) {
        image = ctx.createImageData(W, H);
        uv = new Int32Array(size);
        sun = new Float32Array(size);
        rim = new Float32Array(size);
      }
      const s = Math.sin(cam.lat * rad),
        c = Math.cos(cam.lat * rad),
        r = Math.min(W, H) * 0.425 * cam.zoom;
      for (let y = 0, k = 0; y < H; y++)
        for (let x = 0; x < W; x++, k++) {
          const a = (x + 0.5 - W / 2) / r,
            b = (H / 2 - y - 0.5) / r;
          let lon, lat;
          if (flat) {
            lon = 0.5 + (x + 0.5 - W / 2) / (W * cam.zoom);
            lat =
              0.5 - cam.lat / 180 + ((y + 0.5 - H / 2) * 2) / (W * cam.zoom);
            if (lat < 0 || lat >= 1) {
              uv[k] = -1;
              continue;
            }
            sun[k] = 1;
            rim[k] = 0;
          } else {
            const z2 = 1 - a * a - b * b;
            if (z2 < 0) {
              uv[k] = -1;
              continue;
            }
            const z = Math.sqrt(z2);
            lon = 0.5 + Math.atan2(a, z * c - b * s) / (2 * Math.PI);
            lat = 0.5 - Math.asin(clamp(b * c + z * s, -1, 1)) / Math.PI;
            sun[k] = clamp(
              (-0.78 * a + 0.49 * b + 0.37 * z + 0.22) * 1.45,
              0,
              1.03,
            );
            rim[k] = (1 - z) ** 3;
          }
          uv[k] =
            Math.min(w / 2 - 1, Math.floor((lat * w) / 2)) * w +
            Math.min(w - 1, Math.floor(lon * w));
        }
    }
    const out = image.data,
      shift = Math.round((cam.lon * w) / 360);
    for (let k = 0, i = 0; k < uv.length; k++, i += 4) {
      const p = uv[k];
      if (p < 0) {
        out[i + 3] = 0;
        continue;
      }
      const j = ((p & -w) | ((p + shift) & (w - 1))) * 4;
      const l = sun[k],
        edge = rim[k],
        glow = (night ? night[j] : 0) * Math.max(0, 1 - l * 1.7);
      const haze = (cloud ? cloud[j + 3] * 0.49 : 0) * l,
        brightness = 0.15 + 0.82 * l;
      out[i] = day[j] * brightness * 0.87 + haze + glow * 1.4 + edge * 68;
      out[i + 1] =
        day[j + 1] * brightness * 0.93 + haze + glow * 0.92 + edge * 160 + 6;
      out[i + 2] =
        day[j + 2] * brightness + haze + glow * 0.4 + edge * 235 + 20;
      out[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
  };
}
export function geometry(cam: Camera, flat: boolean, W: number, H: number) {
  const q = cam.lat * rad,
    cs = Math.cos(q),
    sn = Math.sin(q),
    r = Math.min(W, H) * 0.425 * cam.zoom;
  return (p: Pick<GlobeStop, "lat" | "lon">, height = 0) => {
    const d = wrap(p.lon - cam.lon);
    if (flat)
      return [
        W / 2 + ((d * W) / 360) * cam.zoom,
        H / 2 - (((p.lat - cam.lat) * W) / 360) * cam.zoom,
        1,
      ];
    const lat = p.lat * rad,
      f = Math.cos(lat) * Math.cos(d * rad),
      s = Math.sin(lat);
    return [
      W / 2 + r * (1 + height) * Math.cos(lat) * Math.sin(d * rad),
      H / 2 - r * (1 + height) * (s * cs - f * sn),
      s * sn + f * cs,
    ];
  };
}
// Great-circle paths with a small altitude above the surface.
export function arc(a: GlobeStop, b: GlobeStop) {
  const vec = (p: GlobeStop) => [
    Math.cos(p.lat * rad) * Math.cos(p.lon * rad),
    Math.cos(p.lat * rad) * Math.sin(p.lon * rad),
    Math.sin(p.lat * rad),
  ];
  const u = vec(a),
    v = vec(b),
    angle = Math.acos(
      clamp(
        u.reduce((sum, n, i) => sum + n * v[i], 0),
        -1,
        1,
      ),
    );
  return Array.from({ length: 129 }, (_, i) => {
    const t = i / 128,
      h = Math.sin(Math.PI * t) * Math.min(0.075, angle * 0.09);
    const [x, y, z] = u.map(
      (n, j) => n * Math.sin((1 - t) * angle) + v[j] * Math.sin(t * angle),
    );
    return {
      lat: Math.atan2(z, Math.hypot(x, y)) / rad,
      lon: Math.atan2(y, x) / rad,
      h,
    };
  });
}
