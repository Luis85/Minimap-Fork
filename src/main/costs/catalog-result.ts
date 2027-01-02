/** Der bisherige Vorschau-Export nennt höchstens 50 bekannte Treffer. */
import type { RawToolDetail, SearchFacts } from '../../shared/costs/tool-details'
import { searchFacts } from '../../shared/costs/search-facts'

export function catalogResult(raw: RawToolDetail, found?: SearchFacts): { hits: string[]; total: number } | undefined {
  const search = raw.status !== 'failed' && (found ?? searchFacts(raw.name, raw.result))
  if (!search) return
  return { hits: search.hits.slice(0, 50).map((hit) => hit.id), total: search.total }
}
