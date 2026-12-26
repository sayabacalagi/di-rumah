#!/usr/bin/env node
const BASE = process.env.SMOKE_BASE_URL || "https://di-rumah.com";
const ts = Date.now();

const checks = [
  { path: "/", expect: "di-rumah" },
  { path: "/materi", expect: "Materi" },
  { path: "/feed", expect: "di-rumah" },
  { path: "/neverending", expect: "Neverending" },
  { path: "/ranking", expect: "Peringkat" },
  { path: "/api/ranking", expect: "ok" },
  { path: "/manifest.webmanifest", expect: "di-rumah" },
  { path: "/sw.js", expect: "di-rumah-offline" },
  { path: "/offline", expect: "offline" },
];

let failed = 0;

for (const c of checks) {
  const url = `${BASE}${c.path}?smoke=${ts}`;
  try {
    const start = Date.now();
    const res = await fetch(url, { redirect: "follow" });
    const text = await res.text();
    const ms = Date.now() - start;
    const hasMarker = text.toLowerCase().includes(c.expect.toLowerCase());
    if (res.status !== 200 || !hasMarker) {
      failed += 1;
      console.error(`FAIL [${res.status}] ${c.path} (${ms}ms) marker=${hasMarker}`);
    } else {
      console.log(`PASS [200] ${c.path} (${ms}ms)`);
    }
  } catch (err) {
    failed += 1;
    console.error(`ERROR ${c.path}:`, err instanceof Error ? err.message : err);
  }
}

if (failed > 0) {
  console.error(`SMOKE TEST FAILED: ${failed}/${checks.length} route(s) failed.`);
  process.exit(1);
}
console.log(`SMOKE TEST PASSED: ${checks.length}/${checks.length} routes OK.`);
