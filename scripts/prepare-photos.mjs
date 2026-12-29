// Build once per source. Only files in the public image library are eligible.
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const output = "public/photos";
await mkdir(output, { recursive: true });
const manifest = {};
const names = (await readdir("public/images")).sort().filter(name => /^[\w.-]+\.(?:jpe?g|png|webp)$/i.test(name));
const backgrounds = new Map();
for (const file of await readdir("app")) {
  if (!file.endsWith(".css") || file === "photos.generated.css") continue;
  const css = await readFile("app/" + file, "utf8");
  for (const [, token, src] of css.matchAll(/var\((--fv-asset-[\w-]+),\s*url\(["'](\/images\/[^"']+)["']\)/g)) {
    backgrounds.set(token, src);
  }
}

async function prepare(name) {
  const src = "/images/" + name;
  const data = await readFile("public" + src);
  if (data.length < 24000) return;
  const image = sharp(data).rotate();
  const { width, height, orientation, pages } = await image.metadata();
  if (pages > 1) return;
  const original = orientation >= 5 ? height : width;
  const logo = /logo|title|heart/.test(name);
  const widths = (logo ? [180, 360, 640, 960] : [320, 480, 800, 1280, 1920]).filter(w => w < original);
  if (original <= (logo ? 960 : 1920)) widths.push(original);
  const quality = logo ? 90 : 79;
  const id = createHash("sha256").update(data).update("webp-v1-" + quality).digest("hex").slice(0, 16);
  for (const width of widths) {
    const file = output + "/" + id + "-" + width + ".webp";
    if (!existsSync(file)) {
      await image.clone().resize({width}).webp({quality, effort: 3}).toFile(file);
    }
  }
  manifest[src] = { id, widths };
}

// Limit concurrent decoders on the build server.
for (let i = 0; i < names.length; i += 2) await Promise.all(names.slice(i, i + 2).map(prepare));
const entries = Object.entries(manifest).sort();
let css = ":root{";
for (const [token, src] of backgrounds) {
  if (manifest[src]) css += token + ":var(--photo-" + manifest[src].id + ");";
}
css += "}\n";
const variants = new Map(entries.map(([, p]) => [p.id, p.widths]));
for (const [min, target] of [[0, 800], [640, 1280], [1200, 1920]]) {
  if (min) css += "@media(min-width:" + min + "px){";
  css += ":root{";
  for (const [id, widths] of variants) {
    const width = widths.find(w => w >= target) ?? widths.at(-1);
    css += '--photo-' + id + ':url("/photos/' + id + '-' + width + '.webp");';
  }
  css += min ? "}}\n" : "}\n";
}
await writeFile("app/photos.generated.css", css);
await writeFile("lib/photos.generated.json", JSON.stringify(Object.fromEntries(entries)));
console.log("Prepared responsive photos:", entries.length);
