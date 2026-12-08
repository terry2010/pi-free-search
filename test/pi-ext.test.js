// pi extension tests — mock pi API + all engine endpoints redirected offline.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

const ALLVARS = ["FS_ALIYUN_MCP_URL","FS_ANYSEARCH_URL","FS_BAIDU_CHAT_URL","FS_BAIDU_WEB_URL","FS_BING_URL","FS_BOCHA_URL","FS_DDG_HTML_URL","FS_DDG_LITE_URL","FS_DOUBAO_SEARCH_URL","FS_EXA_MCP_URL","FS_EXA_URL","FS_FIRECRAWL_URL","FS_JINA_URL","FS_KEENABLE_MCP_URL","FS_KEENABLE_URL","FS_METASO_URL","FS_OUTCRAWL_URL","FS_PARALLEL_MCP_URL","FS_PARALLEL_URL","FS_SERP_BAIDU_BASE","FS_SERP_SO","FS_SERP_SOGOU_BASE","FS_SERP_TOUTIAO_BASE","FS_SERP_WECHAT_BASE","FS_SERPBASE_URL","FS_SERPER_URL","FS_SERPLY_URL","FS_TAVILY_URL","FS_TINYFISH_MCP_URL","FS_TINYFISH_URL","FS_YOUCOM_FREE_URL","FS_YOUCOM_URL","FS_ZHIHU_MCP_URL","FS_ZHIPU_URL"];

const html = (q) => `<html><head><title>${q} - Search</title></head><body><ol id="b_results"><li class="b_algo"><h2><a href="https://example.com/${q}">${q} result one</a></h2><p>${q} snippet one padding text here</p></li><li class="b_algo"><h2><a href="https://example.org/${q}-two">${q} result two</a></h2><p>${q} snippet two more padding text</p></li></ol>${"<!-- serp chrome padding -->".repeat(120)}</body></html>`;
let server, port;

before(async () => {
  server = http.createServer((req, res) => {
    const q = (new URL(req.url, "http://x").searchParams.get("q") ?? "opencode").replace(/\W/g, "") || "opencode";
    res.setHeader("content-type", "text/html").end(html(q));
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  port = server.address().port;
  process.env.FS_CACHE_DIR = `/tmp/pi-test-cache-${port}`;
  for (const v of ALLVARS) process.env[v] = `http://127.0.0.1:${port}/${v.toLowerCase()}`;
  for (const v of ["HTTP_PROXY","HTTPS_PROXY","http_proxy","https_proxy","ALL_PROXY","all_proxy"]) delete process.env[v];
});
after(() => { server.close(); for (const v of ALLVARS) delete process.env[v]; });

function mockPi() {
  const tools = [];
  return { tools, registerTool(t) { tools.push(t); }, on() {} };
}
async function load() {
  const mod = await import("../extensions/free-search.ts");
  return mod.default;
}

test("extension registers free_search tool with correct contract", async () => {
  const factory = await load();
  assert.equal(typeof factory, "function");
  const pi = mockPi();
  factory(pi);
  assert.equal(pi.tools.length, 3);
  const t = pi.tools[0];
  assert.equal(t.name, "free_search");
  assert.ok(t.description.length > 20);
  assert.ok(t.parameters, "typebox schema present");
  const probe = pi.tools.find((x) => x.name === "free_search_test");
  assert.ok(probe, "free_search_test registered");
  assert.ok(probe.parameters, "probe schema present");
});

test("free_search executes fallback search and formats results", async () => {
  const pi = mockPi();
  (await load())(pi);
  const out = await pi.tools.find((x) => x.name === "free_search").execute("c1", { query: "opencode" }, undefined);
  const text = out.content[0].text;
  assert.match(text, /Engine: /);
  assert.match(text, /example\.com/);
}, 30000);

test("free_search engine=all returns fan-out format with per-engine breakdown", async () => {
  const pi = mockPi();
  (await load())(pi);
  const out = await pi.tools.find((x) => x.name === "free_search").execute("c2", { query: "opencode", engine: "all" }, undefined);
  const text = out.content[0].text;
  assert.match(text, /unique results/);
  assert.match(text, /per-engine/);
}, 30000);

test("free_search empty query returns readable error, never throws", async () => {
  const pi = mockPi();
  (await load())(pi);
  const out = await pi.tools.find((x) => x.name === "free_search").execute("c3", { query: "" }, undefined);
  assert.match(out.content[0].text, /failed|required|error/i);
});

test("free_search_test probe: pinned engine reports ok/failure line offline", async () => {
  const pi = mockPi();
  (await load())(pi);
  const probe = pi.tools.find((x) => x.name === "free_search_test");
  const out = await probe.execute("c4", { engine: "bing" }, undefined);
  const text = out.content[0].text;
  assert.match(text, /Engine test/);
  assert.match(text, /bing/);
}, 30000);

test("free_search_test probe: unpinned run stays offline with per-engine lines", async () => {
  const pi = mockPi();
  (await load())(pi);
  const probe = pi.tools.find((x) => x.name === "free_search_test");
  const out = await probe.execute("c5", {}, undefined);
  assert.match(out.content[0].text, /Engine test \(query "opencode"\)/);
}, 60000);

// ---------- free_fetch ----------

test("free_fetch registered with url required", async () => {
  const pi = mockPi();
  const freeSearch = await load();
  freeSearch(pi);
  const tool = pi.tools.find((x) => x.name === "free_fetch");
  assert.ok(tool, "free_fetch registered");
  const names = pi.tools.map((x) => x.name).sort();
  assert.deepEqual(names, ["free_fetch", "free_search", "free_search_test"]);
});

test("free_fetch extracts content from html endpoint", async () => {
  const pi = mockPi();
  const freeSearch = await load();
  freeSearch(pi);
  const tool = pi.tools.find((x) => x.name === "free_fetch");
  const out = await tool.execute("1", { url: `http://127.0.0.1:${port}/somepage` }, null);
  const text = out.content[0].text;
  assert.match(text, /^Fetched: /);
  assert.ok(text.length > 80, "extracted content present");
});
