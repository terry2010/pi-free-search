/**
 * extensions/free-search.ts — pi extension entry: keyless multi-engine web search.
 *
 * Registers three tools backed by free-search-core:
 * - free_search: failure-aware fallback chain (first healthy engine wins),
 *   engine pinning, or "all" parallel fan-out with consensus-ranked results
 * - free_search_test: live per-engine health probe
 * - free_fetch: page → clean markdown
 * The scheduler is long-lived per session so cooldown memory persists.
 */
import { Type } from 'typebox'
import { createScheduler, normalizeConfig, loadUserConfig, fetchPage } from 'free-search-core'

function formatResults(out, engineLabel) {
  const lines = [`Engine: ${engineLabel}`]
  if (out.failedEngine) lines.push(`Note: ${out.failedEngine.id} failed (${out.failedEngine.failureClass}), fell back`)
  for (const [i, r] of out.sources.entries()) {
    lines.push(`${i + 1}. ${r.title || '(no title)'}\n   ${r.url}${r.snippet ? `\n   ${r.snippet}` : ''}`)
  }
  if (!out.sources.length) lines.push('(no results)')
  return lines.join('\n')
}

function formatFanout(out) {
  const lines = [`Fan-out: ${out.results.length} unique results`]
  for (const [i, r] of out.results.entries()) {
    const tag = r.hits > 1 ? ` [${r.hits} engines: ${r.engines.join(', ')}]` : ` [${r.engines[0]}]`
    lines.push(`${i + 1}. ${r.title || '(no title)'}${tag}\n   ${r.url}${r.snippet ? `\n   ${r.snippet}` : ''}`)
  }
  lines.push('', '--- per-engine ---')
  for (const e of out.byEngine) {
    lines.push(`${e.id}: ${e.ok ? `${e.count ?? 0} results in ${e.ms ?? '?'}ms` : `failed (${e.error ?? 'unusable'})`}`)
  }
  return lines.join('\n')
}

export default function freeSearch(pi) {
  const scheduler = createScheduler({ env: process.env })
  // User control file ~/.free-search/config.json applies: chain/disabledEngines/searxngUrl.
  const cfg = normalizeConfig(loadUserConfig())

  pi.registerTool({
    name: 'free_search',
    label: 'free_search',
    description:
      'Search the web across 25 keyless engines with failure-aware fallback. ' +
      'Pass engine to pin one (bing, exa, keenable, parallel, tinyfish, tavily, ...) or "all" for parallel fan-out with consensus-ranked merged results.',
    parameters: Type.Object({
      query: Type.String({ description: 'Search query, passed verbatim' }),
      engine: Type.Optional(Type.String({ description: 'Engine id, or "all" for fan-out. Omit for fallback chain.' })),
      maxResults: Type.Optional(Type.Number({ description: '1-30, default 10' })),
    }),
    async execute(_id, params, signal) {
      try {
        if (params.engine === 'all') {
          const out = await scheduler.searchAll({ query: params.query, maxResults: params.maxResults, cfg, signal })
          return { content: [{ type: 'text', text: formatFanout(out) }] }
        }
        const out = await scheduler.search({ query: params.query, engine: params.engine, maxResults: params.maxResults, cfg, signal })
        return { content: [{ type: 'text', text: formatResults(out, out.engine ?? params.engine ?? 'unknown') }] }
      } catch (e) {
        return { content: [{ type: 'text', text: `search failed: ${e instanceof Error ? e.message : String(e)}` }] }
      }
    },
  })
  pi.registerTool({
    name: 'free_search_test',
    label: 'free_search_test',
    description:
      'Live health probe for the search engine chain. Tests which engines actually work in the current network right now — ' +
      'per-engine latency, result counts and failure classes (quota/bot-wall/auth/region). Pass engine to probe a single one.',
    parameters: Type.Object({
      engine: Type.Optional(Type.String({ description: 'Probe only this engine. Omit to probe every usable engine in the chain.' })),
    }),
    async execute(_id, params, signal) {
      try {
        const single = typeof params?.engine === 'string' && params.engine.trim() ? params.engine.trim() : null
        const states = scheduler.status(cfg)
        const targets = single ? [{ id: single }] : states.filter((st) => st.usable)
        const lines = []
        for (const target of targets) {
          const r = await scheduler.testEngine(target.id, cfg)
          lines.push(
            r.ok
              ? `- ${r.engine}: ok · ${r.count} result(s) · ${r.ms}ms`
              : `- ${r.engine}: ${r.skipped ? 'skipped' : 'failed'} · ${r.error}${r.class ? ` [${r.class}]` : ''}`,
          )
        }
        const summary = states
          .filter((st) => st.cooling || (!st.usable && st.keyless))
          .map((st) => `- ${st.id}: ${st.cooling ? 'cooling down' : 'not usable (disabled/missing config)'}`)
        return {
          content: [{ type: 'text', text: ['Engine test (query "opencode"):', ...lines, ...(summary.length ? ['', 'Inactive:', ...summary] : [])].join('\n') }],
        }
      } catch (e) {
        return { content: [{ type: 'text', text: `probe failed: ${e instanceof Error ? e.message : String(e)}` }] }
      }
    },
  })
  pi.registerTool({
    name: 'free_fetch',
    label: 'free_fetch',
    description:
      'Fetch a web page and return its main content as clean markdown — read the actual page behind a search result. ' +
      'Zero-config, no API key. Use after free_search when the snippet is not enough.',
    parameters: Type.Object({
      url: Type.String({ description: 'http(s) URL to fetch' }),
      maxChars: Type.Optional(Type.Number({ description: 'Cap extracted content length, default 20000' })),
    }),
    async execute(_id, params, signal) {
      try {
        const page = await fetchPage({ url: params.url, maxChars: params.maxChars, signal })
        return { content: [{ type: 'text', text: `Fetched: ${page.finalUrl} (${page.chars} chars${page.truncated ? ', truncated' : ''})\n\n${page.text}` }] }
      } catch (e) {
        return { content: [{ type: 'text', text: `fetch failed: ${e instanceof Error ? e.message : String(e)}` }] }
      }
    },
  })
}
