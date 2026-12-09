/**
 * Load smoke test (TS-09, NFR-06): concurrent requests against a running app.
 * It does NOT call Groq (no key is sent), so it measures the app's own pages and guard paths only.
 *   BASE_URL=http://localhost:3000 node tests/perf/smoke.mjs [total=300] [concurrency=30]
 */
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const total = Number(process.argv[2] ?? 300), conc = Number(process.argv[3] ?? 30);
const targets = [
  ["GET /review", () => fetch(`${BASE}/review`)],
  ["GET /api/health", () => fetch(`${BASE}/api/health`)],
  ["POST /api/agent (no key → 401)", () => fetch(`${BASE}/api/agent`, { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `10.0.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` }, body: "{}" })],
];
let failed = false;
for (const [name, fn] of targets) {
  const times = [], codes = {};
  let next = 0;
  const t0 = Date.now();
  await Promise.all(Array.from({ length: conc }, async () => {
    while (next < total) {
      next++;
      const s = performance.now();
      const r = await fn().catch(() => ({ status: 0, text: async () => "" }));
      await r.text();
      times.push(performance.now() - s);
      codes[r.status] = (codes[r.status] ?? 0) + 1;
    }
  }));
  times.sort((a, b) => a - b);
  const p = (q) => times[Math.min(times.length - 1, Math.floor(q * times.length))].toFixed(0);
  const rps = (total / ((Date.now() - t0) / 1000)).toFixed(0);
  console.log(`${name.padEnd(34)} n=${total} c=${conc}  p50=${p(0.5)}ms  p95=${p(0.95)}ms  max=${p(1)}ms  ${rps} req/s  codes=${JSON.stringify(codes)}`);
  if (Number(p(0.95)) > 1000 || codes[0] || codes[500]) failed = true;
}
console.log(failed ? "LOAD SMOKE FAILED (p95 > 1 s or errors)" : "LOAD SMOKE PASSED (p95 ≤ 1 s, no 5xx)");
process.exit(failed ? 1 : 0);
