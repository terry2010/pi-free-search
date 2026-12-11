// pi-free-search LIVE e2e — load extension with mock host, execute against real network.
// Complements pi-ext.test.js (offline endpoint-redirected). Run: npm run test:e2e
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.FS_CACHE_DIR = mkdtempSync(join(tmpdir(), "pi-e2e-cache-"));

function mockPi() {
  const tools = [];
  return { tools, registerTool(t) { tools.push(t); }, on() {} };
}
async function loadTools() {
  const mod = await import("../extensions/free-search.ts");
  const pi = mockPi();
  mod.default(pi);
  return pi.tools;
}
const textOf = (out) => (out.content ?? []).filter((c) => c.type === "text" ?? true).map((c) => c.text).join("\n");

test("e2e extension registers the free_* trio", async () => {
  const tools = await loadTools();
  const names = tools.map((t) => t.name).sort();
  assert.deepEqual(names, ["free_fetch", "free_search", "free_search_test"], `tool roster: ${names}`);
});

test("e2e free_search executes live and returns real results", { timeout: 90000 }, async () => {
  const tools = await loadTools();
  const out = await tools.find((t) => t.name === "free_search").execute("e1", { query: "python latest stable release version" }, undefined);
  const text = textOf(out);
  assert.ok(/https?:\/\//.test(text), `no URLs in output: ${text.slice(0, 200)}`);
  console.log(`  [e2e] pi free_search output ${text.length} chars`);
});

test("e2e free_fetch executes live on example.com", { timeout: 60000 }, async () => {
  const tools = await loadTools();
  const out = await tools.find((t) => t.name === "free_fetch").execute("e2", { url: "https://example.com" }, undefined);
  const text = textOf(out);
  assert.ok(/documentation examples|example domain/i.test(text), `fetch wrong: ${text.slice(0, 150)}`);
  const out2 = await tools.find((t) => t.name === "free_fetch").execute("e2b", { url: "https://httpbin.org/html" }, undefined);
  const text2 = textOf(out2);
  assert.ok(/moby-?dick|herman melville/i.test(text2), `atypical-page fetch wrong: ${text2.slice(0, 150)}`);
});

test("e2e free_search_test reports engine health matrix", { timeout: 120000 }, async () => {
  const tools = await loadTools();
  const out = await tools.find((t) => t.name === "free_search_test").execute("e3", {}, undefined);
  const text = textOf(out);
  assert.ok(text.length > 100, `probe thin: ${text.slice(0, 120)}`);
  const okIds = new Set([...text.matchAll(/^- (\w[\w-]*): ok ·/gm)].map((m) => m[1]));
  const inactiveIds = new Set([...text.matchAll(/^- (\w[\w-]*): (?:cooling down|not usable)/gm)].map((m) => m[1]));
  for (const id of inactiveIds) assert.ok(!okIds.has(id), `${id} reported both ok and inactive — false-alive masking!`);
  assert.ok(okIds.size >= 1, "probe reported zero ok engines — fleet fully dead?");
  const statusLines = [...text.matchAll(/^- \w[\w-]*: (?:ok|failed|skipped) ·/gm)];
  assert.ok(statusLines.length >= 5, `probe exercised only ${statusLines.length} engines — coverage regression`);
}, 110000);

test("e2e free_search fan-out: engine all returns consensus breakdown", { timeout: 120000 }, async () => {
  const tools = await loadTools();
  const out = await tools.find((t) => t.name === "free_search").execute("e4", { query: "opencode", engine: "all" }, undefined);
  const text = textOf(out);
  assert.ok(text.length > 100, `fan-out output thin: ${text.slice(0, 150)}`);
  console.log(`  [e2e] pi fan-out output ${text.length} chars`);
}, 110000);
