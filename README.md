# pi-free-search

**Keyless multi-engine web search for the [pi](https://github.com/earendil-works/pi-coding-agent) coding agent — 25 free engines, no API keys.**

One `free_search` tool backed by the failure-aware fallback chain: engines are tried in order, failures classified and remembered, and `"all"` fans out to every engine in parallel with consensus-ranked results. Thin extension over [free-search-core](https://github.com/terry2010/free-search-core).

[![npm](https://img.shields.io/npm/v/pi-free-search)](https://www.npmjs.com/package/pi-free-search)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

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

## Why the chain matters

Free engines fail differently: quota exhaustion, bot-walls, regional blocks. pi-free-search doesn't just fall back — it *classifies* each failure and remembers it with a per-class cooldown (persisted across sessions). A bot-walled engine is skipped for hours, quota-depleted ones for days. Your searches stay fast because dead engines don't get retried every time.

## Fan-out mode

`engine: "all"` — every healthy engine in parallel, results deduplicated by URL and ranked by how many engines agree. Cross-validated answers float to the top; the per-engine breakdown shows exactly who contributed what. Ideal for verification — but each call spends one round of every anonymous quota, so keep it for queries that matter.

## The family

[free-search-core](https://github.com/terry2010/free-search-core) — shared engine layer · [opencode-free-search](https://github.com/terry2010/opencode-free-search) — OpenCode plugin · [free-search](https://github.com/terry2010/free-search) — CLI + MCP server

## License

MIT — derived from [dsh-free-search](https://www.npmjs.com/package/dsh-free-search) by dshtoo, original copyright retained.
