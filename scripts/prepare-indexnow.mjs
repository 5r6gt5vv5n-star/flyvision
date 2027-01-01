import { writeFile } from "node:fs/promises";

// IndexNow verifies ownership by requesting /<key>.txt on the submitted host.
// Generate it at build time so the URL stays out of the public repository.
const key = process.env.INDEXNOW_KEY?.trim();
if (key) {
  if (!/^indexnow-[a-zA-Z0-9-]{8,119}$/.test(key)) {
    throw new Error("INDEXNOW_KEY must start with indexnow- and contain 8–119 more letters, digits or hyphens.");
  }
  await writeFile(`public/${key}.txt`, key, "utf8");
}
