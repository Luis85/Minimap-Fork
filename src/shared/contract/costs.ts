/**
 * Vertrag der Ansicht „Kosten“ (kosten/06, 07). Die Seite meldet sich an
 * (`watch`), holt den Stand (`snapshot`) und folgt dann `changed`, höchstens
 * etwa einmal je Sekunde; geschlossen meldet sie sich ab (`unwatch`). Ohne Abo
 * liest der Hauptprozess nichts nach. Der Stand ist der Stoff (`CostData` in
 * `src/shared/costs/cost-data.ts`); Summen und Beträge rechnet die Oberfläche.
 *
 * „CSV exportieren“: Die Oberfläche baut den Text, `exportCsv` fragt mit dem
 * Speichern-Dialog des Systems nach dem Ort und schreibt die Datei.
 * „Preise konfigurieren“ (kosten/08): `prices` liest die eigenen Preise,
 * `setPrices` schreibt die geänderten nach `prices.json` (`editPrices` in
 * `src/shared/costs/price-edit.ts`); danach rechnen offene Seiten neu.
 */
import * as v from 'valibot'
import { sessionIdSchema } from '../brands'
import type { CostData } from '../costs/cost-data'
import { PRICE_EDIT_MAX } from '../costs/price-edit'
import { PRICE_PROVIDERS } from '../costs/prices'
import { sessionStatuses } from '../session'
import { event, message, none, nothing, request, schemaOf } from './define'

// Ohne `v.finite()`: Das Manifest in JSON Schema kennt es nicht; endliche Werte liefern die Leser.
const count = v.number()
const counts = v.record(v.string(), count)
const ids = v.array(sessionIdSchema)
const text = v.string()
const strings = v.array(text)

const tokens = v.object({
  input: count,
  output: count,
  cacheWrite5m: count,
  cacheWrite1h: count,
  cacheRead: count,
  webSearch: count,
  webFetch: count,
  answers: count
})

const bucket = v.object({
  model: text,
  requestedModel: v.exactOptional(text),
  effort: text,
  day: text,
  tokens
})

const costState = v.object({
  totalCostUSD: count,
  byModel: counts,
  totalDuration: v.exactOptional(count),
  totalAPIDuration: v.exactOptional(count),
  hasUnknownModelCost: v.boolean()
})

const reported = v.variant('kind', [
  v.object({ kind: v.literal('missing') }),
  v.object({ kind: v.literal('own'), cost: costState }),
  v.object({ kind: v.literal('without-origin'), cost: costState, origin: sessionIdSchema }),
  v.object({ kind: v.literal('includes-origin'), cost: costState, origin: sessionIdSchema })
])

const reportedMetrics = v.object({
  linesAdded: v.exactOptional(count),
  linesRemoved: v.exactOptional(count),
  toolMs: v.exactOptional(count),
  apiMsWithoutRetries: v.exactOptional(count)
})

const metrics = v.object({
  tools: counts,
  failedTools: counts,
  changedFiles: strings,
  outsideFiles: count,
  prompts: count,
  turns: count,
  turnMs: count,
  compactions: counts,
  skills: counts,
  webSearches: count,
  webFetches: count,
  prs: v.array(v.object({ number: count, url: text, repository: v.exactOptional(text) })),
  worktree: v.boolean(),
  subagents: count,
  subagentTypes: counts,
  reported: v.variant('kind', [
    v.object({ kind: v.literal('missing') }),
    v.object({ kind: v.picklist(['own', 'without-origin', 'includes-origin']), metrics: reportedMetrics })
  ])
})

const session = v.object({
  sessionId: sessionIdSchema,
  own: v.array(bucket),
  subagents: v.array(bucket),
  startedAt: v.exactOptional(text),
  endedAt: v.exactOptional(text),
  reported,
  runtime: v.exactOptional(v.object({ ms: count, source: v.picklist(['reported', 'timestamps']) })),
  modelTime: v.exactOptional(count),
  route: v.object({ provider: text, credential: text }),
  forkOf: v.exactOptional(sessionIdSchema),
  transcriptMissing: v.boolean(),
  metrics
})

const assignment = v.object({
  folder: ids,
  tickets: v.record(text, v.object({ path: text, feature: text, type: text, sessions: ids })),
  features: v.record(
    text,
    v.object({ id: text, epic: v.exactOptional(text), tickets: strings, direct: ids, sessions: ids })
  ),
  epics: v.record(text, v.object({ id: text, features: strings, direct: ids, sessions: ids })),
  withoutEpic: v.object({ features: strings, sessions: ids }),
  types: v.record(text, ids),
  withoutTicket: ids,
  sessions: v.record(
    text,
    v.object({
      tickets: strings,
      features: strings,
      epics: strings,
      directFeatures: strings,
      directEpics: strings,
      startedFrom: v.exactOptional(sessionIdSchema),
      inheritedFrom: v.exactOptional(sessionIdSchema),
      started: ids
    })
  )
})

const titled = v.object({ title: text })

const names = v.object({
  features: v.record(text, titled),
  tickets: v.record(text, v.object({ title: text, number: text, status: text })),
  epics: v.record(text, titled),
  sessions: v.record(
    text,
    v.object({
      title: v.exactOptional(text),
      status: v.exactOptional(v.picklist(sessionStatuses)),
      origin: v.exactOptional(v.picklist(['app', 'vscode', 'cli'])),
      location: v.exactOptional(v.picklist(['app', 'terminal', 'background', 'nowhere'])),
      archived: v.exactOptional(v.literal(true))
    })
  )
})

const price = v.object({
  model: text,
  provider: v.exactOptional(v.picklist(PRICE_PROVIDERS)),
  prices: v.object({
    input: count,
    output: count,
    cacheWrite5m: count,
    cacheWrite1h: count,
    cacheRead: count,
    webSearchPer1k: count
  }),
  asOf: v.exactOptional(text),
  source: v.exactOptional(text),
  own: v.exactOptional(v.literal(true))
})

const ownPrices = v.object({ own: v.array(price), invalid: v.boolean(), builtInAsOf: text })

const data = schemaOf<CostData>()(
  v.object({
    revision: count,
    root: text,
    timeZone: text,
    today: text,
    book: v.object({ state: v.picklist(['stored', 'unavailable', 'newer']), rebuiltAt: v.exactOptional(text) }),
    prices: ownPrices,
    sessions: v.array(session),
    assignment,
    names,
    running: ids
  })
)

/** So groß darf der Text einer CSV-Datei höchstens sein. */
export const COST_CSV_MAX = 32 * 1024 * 1024

/** `denied`: keine Rechte am gewählten Ort; `io`: Schreiben scheiterte sonst. */
export const COST_EXPORT_REASONS = ['denied', 'io'] as const

const exported = v.variant('kind', [
  v.object({ kind: v.literal('saved') }),
  v.object({ kind: v.literal('cancelled') }),
  v.object({ kind: v.literal('failed'), reason: v.picklist(COST_EXPORT_REASONS) })
])

const modelId = v.pipe(v.string(), v.nonEmpty(), v.maxLength(200))
const tokenPrice = v.exactOptional(v.pipe(v.number(), v.minValue(0)))

/** `invalid`: ein Eintrag wäre ungültig (etwa ein neues Modell ohne alle fünf Preise); `newer`: `prices.json` stammt von einer neueren Fassung; `io`: Lesen oder Schreiben scheiterte. */
export const PRICE_WRITE_REASONS = ['invalid', 'newer', 'io'] as const

const priceWrite = v.variant('kind', [
  v.object({ kind: v.literal('saved') }),
  v.object({ kind: v.literal('failed'), reason: v.picklist(PRICE_WRITE_REASONS) })
])

export const costs = {
  /** Ab jetzt liest der Hauptprozess für dieses Fenster nach, wenn sich Transkripte oder Board ändern. Ändert nichts. */
  watch: request('costs.watch', { in: none, out: nothing, reads: true }),
  /** Die Seite ist zu: nicht mehr nachlesen. */
  unwatch: message('costs.unwatch', { in: none, reads: true }),
  /** Der Stand für den Ordner des Fensters; liest, was seit dem letzten Mal dazukam. */
  snapshot: request('costs.snapshot', { in: none, out: data, reads: true }),
  /**
   * „CSV exportieren“: fragt mit dem Speichern-Dialog des Systems, Vorschlag
   * `suggestedName`, und schreibt `text` dorthin. Abbrechen ist kein Fehler.
   */
  exportCsv: request('costs.export-csv', {
    in: v.object({
      suggestedName: v.pipe(v.string(), v.nonEmpty(), v.maxLength(200)),
      text: v.pipe(v.string(), v.maxLength(COST_CSV_MAX))
    }),
    out: exported
  }),
  /** Die eigenen Preise aus `prices.json`, ob sie ungültig war, und der Stand der eingebauten Tabelle. */
  prices: request('costs.prices', { in: none, out: ownPrices, reads: true }),
  /**
   * „Übernehmen“ im Dialog „Preise konfigurieren“: nur die geänderten Preise je Modell (`set`) und
   * die Modelle, deren eigene Werte zurückgehen (`reset`). Gespeichert rechnen offene Seiten neu.
   */
  setPrices: request('costs.set-prices', {
    in: v.object({
      set: v.pipe(
        v.array(
          v.object({
            model: modelId,
            prices: v.object({
              input: tokenPrice,
              output: tokenPrice,
              cacheWrite5m: tokenPrice,
              cacheWrite1h: tokenPrice,
              cacheRead: tokenPrice
            })
          })
        ),
        v.maxLength(PRICE_EDIT_MAX)
      ),
      reset: v.pipe(v.array(modelId), v.maxLength(PRICE_EDIT_MAX))
    }),
    out: priceWrite
  }),
  /** Ein neuer Stand für ein Fenster mit Abo, nur wenn er sich geändert hat. */
  changed: event('costs.changed', data)
}
