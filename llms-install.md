# Installing pi-free-search

Keyless multi-engine web search for the pi coding agent — 25 free engines, no API keys, no accounts.

## Install

```bash
pi install npm:pi-free-search
```

- `pi install npm:pi-free-search -l` installs project-locally (only for the current project) — the verified isolation path.
- Requires Node.js >= 20 and the `typebox` peer dependency (provided by pi itself).
- Runtime dependency `free-search-core@^0.2.0` resolves automatically at install.

## Verify it works

Ask the agent to run `free_search_test` — it probes every engine live and reports which ones work in your network, with latency and failure class. Or just search: `free_search` returns results annotated with the engine that served them.

## Tools

| tool | args | effect |
|---|---|---|
| `free_search` | `query` (required), `engine?`, `maxResults?` | fallback-chain search; `engine` pins one id or `"all"` for consensus fan-out; `maxResults` 1–30 |
| `free_fetch` | `url` (required), `maxChars?` | fetch a page → clean markdown (default cap 20000) |
| `free_search_test` | `engine?` | live health probe per engine |

## Not the right fit? Pick the right family member

- **OpenCode editor** → `opencode-free-search` · **Kilo CLI** → `kilo-free-search`
- **Any MCP host** → `@free-search/mcp` (canonical MCP shell)
- **Terminal / scripting** → `free-search-cli` (canonical CLI — `npx -y free-search-cli` is bin-collision-immune)
- **Embedding in your own app** → `free-search-core` is the engine library

## Troubleshooting

- **All engines failing** → check proxy env vars (`HTTP_PROXY`/`HTTPS_PROXY`/`NO_PROXY` are honored, lowercase too). Run `free_search_test` to see per-engine failure classes.
- **Want debug evidence** → set `{"debugLog": true}` in `~/.free-search/config.json`; JSONL logs land in the debug log directory.
- **Tool names look different in another host** → MCP shells rename tools via `FS_TOOL_*` env vars; this extension's names are fixed `free_*` (native contract).
