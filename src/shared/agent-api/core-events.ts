/**
 * Was der Kern ohne Fenster (`minimap serve`, agenten-zugriff/31) und die CLI, die ihn gestartet hat, über die Pipes des
 * Kindprozesses austauschen (agenten-zugriff/32). Der Kern schreibt auf stdout je Ereignis eine Zeile JSON; die Wörter
 * dazu gibt die CLI aus. Zurück geht eine Zeile `stop` auf stdin; das Ende von stdin heißt, dass die CLI fort ist.
 *
 * Die Rückfrage zur Stufe (agenten-zugriff/46, ADR 0059) geht über dieselbe Leitung: Der Kern nennt jede offene Anfrage
 * mit einer Kennung (`access-asked`), die CLI antwortet mit einer Zeile JSON (`accessAnswerLine`). Diese Pipes hat nur
 * der Prozess, der den Kern gestartet hat; an der lokalen Tür gibt es keinen Rahmen, der antworten könnte.
 * So geht es auf jedem System gleich: Unter Windows hat das Programm der App keine Konsole und
 * bekommt kein Strg+C. Rein: kein Node, kein Electron.
 */
import * as v from 'valibot'
import { ACCESS_DURATIONS, GRANT_LEVELS } from './access'
import { servedNews, servedOrder, type ServedOrder } from './core-remote'
import { AGENT_DOOR_CLOSED_REASONS } from './door-state'
import { CORE_HELD_REASONS, NOT_CHECKED_CAUSES, REMOTE_SERVE_REASONS } from './own-commands'

/** Die Kennung einer offenen Anfrage; der Kern vergibt jede nur einmal. */
const request = v.pipe(v.number(), v.integer(), v.minValue(1))

/** Warum eine Antwort der CLI nichts erteilte. Die Anfrage ist dann weiter offen, unter derselben Kennung. */
const NOT_GRANTED = ['not-recorded', 'access-higher', 'access-off'] as const

const path = v.pipe(v.string(), v.maxLength(4_096))

const coreEventSchema = v.variant('event', [
  /**
   * Die Tür ist offen und der Start durch. `server`: der Schalter `mcpServerMinimap`; aus antwortet sie `server-disabled`.
   * `shares`: Remote Control beginnt ohne `--remote`, weil der Nutzer es mit der App einschaltet (remote-control/369).
   * `files`: wo sein Protokoll, sein Leistungsprotokoll und das Journal der Ereignisse (ein Ordner) liegen. Deren Inhalt
   * kommt nie über diese Leitung (remote-control/482, 516).
   */
  v.object({
    event: v.literal('ready'),
    server: v.picklist(['on', 'off']),
    waiting: v.optional(v.boolean()),
    shares: v.optional(v.literal('app')),
    files: v.optional(v.object({ log: path, events: path, performance: path }))
  }),
  /** Ob das Leistungsprotokoll jetzt mitschreibt, auf jeden Auftrag dazu (remote-control/516). */
  v.object({ event: v.literal('performance-log'), on: v.boolean() }),
  /** Die Unit wird angehalten. Die CLI nennt einmal die betroffene Arbeit. */
  v.object({ event: v.literal('service-ending'), reason: v.optional(v.picklist(CORE_HELD_REASONS)) }),
  /** Die Tür ging nicht auf; der Kern endet. */
  v.object({ event: v.literal('closed'), reason: v.picklist(AGENT_DOOR_CLOSED_REASONS) }),
  /** `--remote`: Es gibt keine Freigabe; der Kern endet (remote-control/85). */
  v.object({ event: v.literal('remote-closed'), reason: v.picklist(REMOTE_SERVE_REASONS) }),
  /** `--remote`: der Stand der Geräte, nach „bereit“, nach jeder Änderung und auf jeden Auftrag (remote-control/146). */
  servedNews,
  /** Auf `stop` hin: `reason` hält den Kern, er läuft weiter. `cause`: woran es bei `not-checked` liegt, wenn das feststeht. */
  v.object({
    event: v.literal('busy'),
    reason: v.picklist(CORE_HELD_REASONS),
    cause: v.fallback(v.optional(v.picklist(NOT_CHECKED_CAUSES)), undefined)
  }),
  /** Ein Aufrufer bittet um eine Stufe, und niemand hat geantwortet. `name` vergab der Nutzer oder das Agentenprofil. */
  v.object({
    event: v.literal('access-asked'),
    request,
    holder: v.object({
      kind: v.picklist(['agent', 'client']),
      id: v.pipe(v.string(), v.maxLength(120)),
      name: v.pipe(v.string(), v.maxLength(200))
    }),
    folder: v.pipe(v.string(), v.maxLength(4_096)),
    level: v.picklist(GRANT_LEVELS)
  }),
  /** Die Anfrage ist nicht mehr offen, ohne Antwort dieser CLI: im Fenster beantwortet, erhöht oder widerrufen. */
  v.object({ event: v.literal('access-closed'), request }),
  /**
   * Was aus der Antwort der CLI wurde; `gone`: Die Anfrage war nicht mehr offen, geändert ist nichts. Jeder Grund aus
   * `NOT_GRANTED` ändert auch nichts, doch sie bleibt offen; `not-recorded`: Das Journal der Erteilungen lässt sich nicht
   * schreiben (agenten-zugriff/45).
   */
  v.object({
    event: v.literal('access-answered'),
    request,
    outcome: v.picklist(['granted', 'declined', 'gone', ...NOT_GRANTED])
  })
])
export type CoreEvent = v.InferOutput<typeof coreEventSchema>

/** Eine offene Anfrage, wie der Kern sie der CLI nennt. */
export type AskedAccess = Omit<Extract<CoreEvent, { event: 'access-asked' }>, 'event'>
export type AccessOutcome = Extract<CoreEvent, { event: 'access-answered' }>['outcome']

/** Ist die Anfrage nach diesem Ausgang noch offen, mit dem Grund, warum nichts erteilt ist? */
export const stillOpen = (outcome: AccessOutcome): boolean =>
  (NOT_GRANTED as readonly AccessOutcome[]).includes(outcome)

/** Die Bitte der CLI an den Kern, sich zu beenden, je Strg+C eine; die zweite kurz darauf setzt es durch. */
export const CORE_STOP_LINE = 'stop'
/** Nur für das Anhalten eines direkt von systemd gestarteten Dienstes (E308). */
export const SERVICE_STOP_LINE = 'service-stop'
export const SERVICE_ARGUMENT = '--systemd-service'

export const coreEventLine = (event: CoreEvent): string => JSON.stringify(event)

/** Das Ereignis einer Zeile; jede andere Zeile (Electron schreibt unter Windows zuerst eine leere) ist `undefined`. */
export const readCoreEvent = (line: string): CoreEvent | undefined => readLine(coreEventSchema, line)

/** Länger ist keine Zeile an den Kern; eine längere übergeht er ganz. */
export const CORE_LINE_MAX = 256

const accessAnswerSchema = v.strictObject({
  access: v.strictObject({ request, answer: v.picklist([...ACCESS_DURATIONS, 'decline']) })
})
/** Die Antwort des Nutzers auf genau eine Anfrage: erteilt für eine Frist, oder abgelehnt. */
export type AccessAnswer = v.InferOutput<typeof accessAnswerSchema>['access']

export const accessAnswerLine = (access: AccessAnswer): string => JSON.stringify({ access })

/** Die Antwort einer Zeile an den Kern; jede andere und jede zu lange ist `undefined`. */
export const readAccessAnswer = (line: string): AccessAnswer | undefined =>
  line.length > CORE_LINE_MAX ? undefined : readLine(accessAnswerSchema, line)?.access

const performanceOrderSchema = v.strictObject({ performance: v.picklist(['on', 'off']) })

/** Schaltet das Leistungsprotokoll ein oder aus (remote-control/516). */
export const performanceOrderLine = (on: boolean): string => JSON.stringify({ performance: on ? 'on' : 'off' })

/** `true`: ein, `false`: aus; `undefined`: Die Zeile ist kein solcher Auftrag. */
export function readPerformanceOrder(line: string): boolean | undefined {
  const order = line.length > CORE_LINE_MAX ? undefined : readLine(performanceOrderSchema, line)
  return order && order.performance === 'on'
}

const servedOrderSchema = v.strictObject({ remote: servedOrder })

/** Ein Auftrag zu den Geräten des Servers, getippt am Terminal (remote-control/146). */
export const servedOrderLine = (remote: ServedOrder): string => JSON.stringify({ remote })

export const readServedOrder = (line: string): ServedOrder | undefined =>
  line.length > CORE_LINE_MAX ? undefined : readLine(servedOrderSchema, line)?.remote

function readLine<S extends v.GenericSchema>(schema: S, line: string): v.InferOutput<S> | undefined {
  try {
    const read = v.safeParse(schema, JSON.parse(line))
    return read.success ? read.output : undefined
  } catch {
    return undefined
  }
}
