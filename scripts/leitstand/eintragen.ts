/** Trägt ein, was `zaehlen` gerechnet hat, und nennt die Tickets hinter jeder Zahl. Geändert wird das rohe JSON. */
import { asObject } from '../../src/shared/util/as-object.ts'
import { setCounts } from './aendern.ts'
import { TEXT } from './beschriftung.ts'
import type { RunFile } from './dateien.ts'
import type { StrandCount } from './zaehlen.ts'

const { counting, text } = TEXT
const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
const named = (what: string, ids: readonly string[]): string[] => (ids.length ? [`  ${what}: ${ids.join(', ')}`] : [])

/** Trägt die Metriken eines Strangs ein. Der Satz dazu (`next`) und umbenannte Bereiche bleiben, alles Gezählte ist neu. */
function enterMetrics(strand: Record<string, unknown>, { metrics }: StrandCount): string[] {
  if (!metrics) return [`  ${counting.partial}`]
  const { ready: before, criteria: _, areas: old, ...rest } = asObject(strand['metrics'])
  const { ready, building, held, yours, criteria, areas } = metrics
  const titles = new Map(asList(old).map((one) => [asObject(one)['id'], asObject(one)['title']]))
  strand['metrics'] = {
    ...rest,
    ready: ready.length,
    yours: yours.length,
    ...(criteria && { criteria }),
    ...(areas.length && { areas: areas.map((area) => ({ ...area, title: titles.get(area.id) ?? area.title })) })
  }
  const parts = [text.ready(ready.length), text.yours(yours.length)]
  if (criteria) parts.push(text.criteria(criteria.done, criteria.total))
  return [
    counting.strand(String(strand['title']), parts),
    ...named(counting.ready, ready),
    ...named(counting.building, building),
    ...named(counting.held, held),
    ...named(counting.yours, yours),
    ...(rest['next'] && before !== ready.length ? [`  ${counting.next}`] : [])
  ]
}

/** Schreibt die Zahlen eines Strangs an genau die Stellen, an denen sie gezählt wurden. */
export function enterCounts({ raw, run }: RunFile, counted: StrandCount): string[] {
  const { strand: at, milestones, own } = counted
  const strand = run.strands[at]
  const target = asObject(asList(raw['strands'])[at])
  const stand = strand?.stand ?? run.stand ?? ''
  const parts = milestones.flatMap(({ milestone, counts, unknown, ambiguous }) => {
    const one = strand?.milestones[milestone]
    const id = `${strand?.id ?? at + 1}/${milestone + 1}`
    return [
      `${setCounts(asList(target['milestones'])[milestone], id, { ...counts })} (${one?.title})`,
      ...named(counting.missing(one?.stand ?? stand), unknown),
      ...named(counting.ambiguous, ambiguous)
    ]
  })
  if (own) Object.assign(target, own.counts)
  // Mit Meilensteinen steht dort schon, was fehlt; für den Strang bleibt, was in keinem steht.
  const outside = own?.outside ?? []
  const about = (lines: readonly string[]): string[] =>
    lines.filter((line) => !milestones.length || outside.some((id) => line === id || line.startsWith(`${id} `)))
  return [
    ...parts,
    ...enterMetrics(target, counted),
    ...(milestones.length ? named(counting.outside, outside) : []),
    ...(own ? named(counting.missing(stand), about(own.unknown)) : []),
    ...(own ? named(counting.ambiguous, about(own.ambiguous)) : [])
  ]
}
