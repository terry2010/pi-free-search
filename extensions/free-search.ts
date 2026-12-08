/**
 * extensions/free-search.ts — pi extension entry: keyless multi-engine web search.
 *
 * Registers a single `free_search` tool backed by free-search-core:
 * - default: failure-aware fallback chain (first healthy engine wins)
 * - engine pinned: force one engine
 * - engine "all": parallel fan-out with consensus-ranked merged results
 * The scheduler is long-lived per session so cooldown memory persists.
 */
import { Type } from 'typebox'
import { createScheduler, normalizeConfig } from 'free-search-core'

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
  const cfg = normalizeConfig({})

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
}
