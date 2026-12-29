import { storageStatus, backupStatus, databaseStatus } from "../lib/security-status.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { allowed, matches } from "../lib/upload-policy.ts";
import { newsHref } from "../lib/news-href.ts";
import { sessionKey } from "../lib/admin-env.ts";
import config from "../next.config.mjs";

test("public photos and private show materials have different size and type rules", () => {
  const mb = 1024 * 1024;
  const png = {name:"афиша.PNG",mimeType:"image/png",bytes:5*mb};
  assert.ok(allowed(png, "media"));
  for (const kind of ["media","material"]) {
    assert.equal(allowed({...png,bytes:5*mb+1},kind),false);
    for (const name of ["a.exe","../a.png","а.png.exe","a.jpg","x\u202e.png"]) {
      assert.equal(allowed({...png,name},kind),false);
    }
  }
  const audio = {name:"show.mp3",mimeType:"audio/mpeg",bytes:100*mb};
  assert.ok(allowed(audio,"material"));
  assert.equal(allowed(audio,"media"),false);
  assert.equal(allowed({...audio,bytes:audio.bytes+1},"material"),false);
});

test("photo file markers, truncated files and wrong type", () => {
  const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=","base64");
  assert.ok(matches("image/png",png.length,png));
  assert.equal(matches("image/jpeg",png.length,png),false);
  assert.equal(matches("image/png",png.length-1,png.subarray(0,-1)),false);
  assert.equal(matches("image/webp",36,Buffer.alloc(36)),false);
});

test("check show materials before storing", () => {
  const wav=Buffer.from("RIFF....WAVEfmt ");
  assert.ok(matches("audio/wav",wav.length,wav));
  assert.equal(matches("audio/mpeg",wav.length,wav),false);
  const pdf=Buffer.from("%PDF-1.6\n%%EOF");
  assert.ok(matches("application/pdf",pdf.length,pdf));
  assert.equal(matches("video/mp4",pdf.length,pdf),false);
  const zip = Buffer.from("PK\x03\x04"+"0".repeat(26));
  assert.equal(matches("application/vnd.openxmlformats-officedocument.wordprocessingml.document",zip.length,zip),false);
});

test("news links accept site paths and HTTPS only", () => {
  const href = value => newsHref({slug:"show",href:value});
  for (const value of ["javascript:void(0)","//example.org","/\\example.org","data:text/plain,x","https://user@example.org",null]) {
    assert.equal(href(value),"/news/show");
  }
  assert.equal(href("/news/2027"),"/news/2027");
  assert.equal(href("https://example.org/a"),"https://example.org/a");
});

test("session keys reject missing and sample values", () => {
  const previous = process.env.SESSION_SECRET;
  try {
    delete process.env.SESSION_SECRET;
    assert.throws(sessionKey);
    process.env.SESSION_SECRET="replace-with-"+"x".repeat(32);
    assert.throws(sessionKey);
    process.env.SESSION_SECRET=randomBytes(32).toString("hex");
    assert.equal(sessionKey().length,64);
  } finally {
    if (previous === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET=previous;
  }
});

test("protected pages have a server guard and noindex headers", async () => {
  const base = new URL("../app/admin/",import.meta.url);
  for (const path of readdirSync(base,{recursive:true})) {
    if (!path.endsWith("page.tsx") || path === "login/page.tsx") continue;
    assert.match(readFileSync(new URL(path,base),"utf8"),/await\s+requireAdmin\s*\(/,path);
  }
  const rules = await config.headers();
  for (const section of ["admin","backstage","api/admin","api/backstage"]) {
    assert.ok(rules.find(r=>r.source==="/"+section+"/:path*").headers.some(h=>h.key==="X-Robots-Tag" && h.value.includes("noindex")));
  }
  assert.ok(rules[0].headers.some(h=>h.key==="X-Content-Type-Options" && h.value==="nosniff"));
});

test("admin status never includes environment values", () => {
  const values = {
    AWS_ENDPOINT_URL_S3: "https://example.org", AWS_ACCESS_KEY_ID: "sample-id",
    AWS_REGION: "sample-region", AWS_SECRET_ACCESS_KEY: randomBytes(32).toString("hex"),
  };
  const message = storageStatus(values);
  for (const value of Object.values(values)) assert.ok(!message.includes(value));
  assert.match(message,/HTTPS/);
  assert.match(storageStatus({VERCEL:"1"}),/не настроено/);
  assert.match(storageStatus({...values,AWS_REGION:""}),/не все/);
  assert.match(storageStatus({...values,AWS_ENDPOINT_URL_S3:"http://example.org"}),/Проверьте/);
});

test("backup status distinguishes missing and stale records", () => {
  const now=Date.now(), week=7*86400000;
  assert.match(backupStatus(null,now),/нет записей/);
  assert.match(backupStatus(new Date(now-week),now),/расписание/);
  assert.doesNotMatch(backupStatus(new Date(now-1),now),/расписание/);
});

test("client TLS policy stays separate from the last hop and never prints database details", () => {
  const host = "fictional-test.neon.tech";
  const base = "postgresql://" + host + "/sample";
  const result = databaseStatus(base + "?sslmode=require", false);
  assert.match(result, /требует TLS/);
  assert.match(result, /Прокси Neon/);
  assert.ok(!result.includes(host));
  assert.match(databaseStatus(base, undefined), /предпочитает/);
  assert.match(databaseStatus(base + "?sslmode=disable", false), /отключён/);
  assert.match(databaseStatus("postgresql://example.org/db?sslmode=require", true), /подтверждает/);
  assert.doesNotMatch(databaseStatus("postgresql://example.org/db", false), /подтверждает/);
  assert.doesNotMatch(databaseStatus(base+"?host=example.org",false),/Прокси Neon/);
});
