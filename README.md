# pi-free-search

Keyless multi-engine web search for the [pi](https://github.com/earendil-works/pi-coding-agent) coding agent. 25 free engines, no API keys required, failure-aware fallback chain. Built on [free-search-core](https://www.npmjs.com/package/free-search-core).

## Install

```
pi install npm:pi-free-search
```

## What you get

A `free_search` tool your agent can call:

- `query` (required) — search text, passed verbatim
- `engine` (optional) — pin one engine (`bing`, `exa`, `keenable`, `parallel`, `tinyfish`, `tavily`, ...) or `"all"` for parallel fan-out with consensus-ranked merged results
- `maxResults` (optional) — 1–30

## How it works

Default mode walks a fallback chain — the first healthy engine wins. Failures are classified (quota, bot-wall, auth, region) and remembered: unhealthy engines are skipped for minutes to days depending on the failure class, persisted across sessions.

Fan-out mode (`engine: "all"`) queries every engine in parallel, deduplicates by URL, and ranks by cross-engine consensus — results corroborated by multiple engines float to the top. Great for verification and high-stakes queries; note it burns one round of every anonymous engine's quota per call.

## License

MIT — derived from dsh-free-search by dshtoo, original copyright retained.
