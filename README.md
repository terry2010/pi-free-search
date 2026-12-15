# pi-free-search

**Keyless multi-engine web search for the [pi](https://github.com/earendil-works/pi-coding-agent) coding agent — 25 free engines, no API keys.**

Three tools backed by the failure-aware fallback chain: `free_search` tries engines in order, classifies and remembers failures, and `"all"` fans out to every engine in parallel with consensus-ranked results; `free_fetch` reads the actual page; `free_search_test` probes live engine health. Thin extension over [free-search-core](https://github.com/terry2010/free-search-core).

[![npm](https://img.shields.io/npm/v/pi-free-search)](https://www.npmjs.com/package/pi-free-search)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![core](https://img.shields.io/badge/core-free--search--core-blue)](https://www.npmjs.com/package/free-search-core)

## Install

```bash
pi install npm:pi-free-search
```

## Usage

Ask your agent naturally:

```
用 free_search 搜索 "opencode plugin market"
用 free_search 搜索 "DeepSeek 公告"，engine 用 bing
用 free_search 搜索 "awesome-opencode-market"，engine 用 all
```

| argument | effect |
|---|---|
| `query` (required) | search text, passed verbatim |
| `engine` | pin one engine — or `"all"` for parallel fan-out with consensus ranking |
| `maxResults` | 1–30 |

**`free_search_test`** — live health probe: which engines work in *your* network right now. Per-engine latency, result counts, failure classes. Pass `engine` to probe a single one, or nothing to probe them all.

**`free_fetch`** — fetch any web page and get its main content as clean markdown. Zero-config companion to `free_search`: search finds the candidates, `free_fetch` reads the actual page. Useful when the snippet is not enough.

## Why the chain matters

Free engines fail differently: quota exhaustion, bot-walls, regional blocks. pi-free-search doesn't just fall back — it *classifies* each failure and remembers it with a per-class cooldown (persisted across sessions). A bot-walled engine is skipped for hours, quota-depleted ones for days. Your searches stay fast because dead engines don't get retried every time.

## Fan-out mode

`engine: "all"` — every healthy engine in parallel, results deduplicated by URL and ranked by how many engines agree. Multi-engine agreement floats to the top; the per-engine breakdown shows exactly who contributed what. Ideal for high-stakes queries — but agreement is a prioritization signal, not proof: several engines can surface the same popular page, so verify key claims by fetching the sources. Each call spends one round of every anonymous quota, so keep it for queries that matter.

## User configuration

The shared user control file `~/.free-search/config.json` applies here too — `chain`, `disabledEngines`, `searxngUrl`, `keys`, `blockedDomains`, `maxResults`, default `timeRange` — loaded once at startup, invalid entries dropped. `FS_CONFIG` env overrides the path.

## The free-search family

One engine layer, many ways to use it — pick yours:

- **[pi-free-search](https://www.npmjs.com/package/pi-free-search)** — this package, the pi extension.
- **[free-search](https://www.npmjs.com/package/free-search)** — the command-line tool (`free-search "anything"`) and `--mcp` mode for any MCP host. **Start here if unsure.**
- **[free-search-core](https://www.npmjs.com/package/free-search-core)** — the engine library everything is built on: 25 search engines, zero dependencies, zero API keys. For developers embedding search in their own tools.
- **[@free-search/mcp](https://www.npmjs.com/package/@free-search/mcp)** — the canonical MCP shell; every family host plugin wraps it.
- **[opencode-free-search](https://www.npmjs.com/package/opencode-free-search)** — the plugin for the OpenCode AI editor.
- **[kilo-free-search](https://www.npmjs.com/package/kilo-free-search)** — the native plugin for the Kilo CLI.
- **[claude-free-search](https://github.com/terry2010/claude-free-search)** — the flagship plugin repo covering Claude Code and the Codex/Grok marketplaces; also the source format for the Cline, Copilot, Cursor, Junie and Vibe integrations.

All are free (MIT), need no accounts or API keys, and share the same engine core.

## License

MIT — derived from [dsh-free-search](https://www.npmjs.com/package/dsh-free-search) by dshtoo, original copyright retained.

