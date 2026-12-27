/**
 * Der eine Rückweg aus dem Interaktionsgast (Auftrag 03, vertrag.md „SDK im
 * Gast“, sicherheit.md „Kommunikation“): Der Gast hat keinen Preload und kein
 * IPC. Der Host legt über den Debugger eine Bindung an, die nur Text in den
 * Hauptprozess gibt, und davor ein kleines SDK `minimap` mit `select` (eine
 * Auswahl melden) und `request` (eine Folgeaktion vorschlagen), beide ohne
 * Rückgabe. Dazu `saveState` und `restoreState` (Ticket 09): Der Gast meldet
 * seinen Checkpoint und bekommt ihn in einem neuen Gast derselben Fassung
 * zurück; ihn schreibt der Host beim Ausliefern der Seite ins SDK
 * (`guestSdkSource`), der Rückweg bleibt einseitig. Ebenso `response` (Ticket
 * 35): die Antwort auf eine freigegebene Anfrage, die der Host vor dem Laden
 * abgerufen hat; der Gast selbst erreicht kein Netz.
 *
 * Was ankommt, ist ein Vorschlag (`GuestProposal`), nie eine Antwort: Eine
 * Antwort erzeugt nur der vertrauenswürdige App-Rahmen nach einer Bestätigung
 * des Nutzers (Ticket 04). Darum kennt das Schema weder `answer` noch
 * `submit` oder `confirm`, und dieses Modul nichts aus `responses.ts`.
 */
import * as v from 'valibot'
import { isRecord } from '../util/as-object'
import { keptRecord } from '../util/whole-record'
import { readGuestState, type SavedGuestState } from './guest-checkpoint'
import { localIdSchema } from './ids'
import type { NetworkResult } from './network-access'
import type { SharedCopy } from './project-content'

/** Der Name der Bindung im Gast; das SDK ist der einzige vorgesehene Aufrufer. */
export const BRIDGE_BINDING = '__minimapInteractionBridge'

/** Größter Text einer Nachricht in UTF-16-Einheiten; größer wird verworfen, ohne zu lesen. */
const MAX_MESSAGE_LENGTH = 16 * 1024

/** Höchstens so viele Felder trägt ein Vorschlag neben `action`. */
const MAX_REQUEST_FIELDS = 16

const primitive = v.union([v.pipe(v.string(), v.maxLength(1024)), v.number(), v.boolean(), v.null()])

const selectionSchema = v.strictObject({
  questionId: localIdSchema,
  optionIds: v.pipe(v.array(localIdSchema), v.minLength(1), v.maxLength(64))
})

const requestSchema = v.pipe(
  keptRecord(localIdSchema, primitive),
  v.check((request) => Object.keys(request).length <= MAX_REQUEST_FIELDS + 1)
)

const messageSchema = v.variant('kind', [
  v.strictObject({ v: v.literal(1), kind: v.literal('selection'), selection: selectionSchema }),
  v.strictObject({ v: v.literal(1), kind: v.literal('request'), request: requestSchema }),
  v.strictObject({ v: v.literal(1), kind: v.literal('checkpoint'), checkpoint: v.unknown() })
])

/**
 * Was der Gast vorschlägt: eine Auswahl, eine Folgeaktion oder seinen Checkpoint (Ticket 09). Keine Antwort. `dropped`
 * nennt Feldnamen, die nicht erlaubt sind und deren Wert darum nicht ankommt (Ticket 83).
 */
export type GuestProposal =
  | { kind: 'selection'; questionId: string; optionIds: string[] }
  | { kind: 'request'; action: string; data: Record<string, string | number | boolean | null> }
  | { kind: 'checkpoint'; state: SavedGuestState }
  | { kind: 'dropped'; fields: string[] }

/** Das JSON einer Nachricht; `undefined` bei einem zu langen oder kaputten Text. */
function jsonOf(text: unknown): unknown {
  if (typeof text !== 'string' || text.length > MAX_MESSAGE_LENGTH) return undefined
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

const isFieldName = (name: string): boolean => v.is(localIdSchema, name)
/** Die festen Felder eines Checkpoints; eigene Werte stehen unter `values`. */
const isStateField = (name: string): boolean => ['step', 'values', 'focus'].includes(name)

/** Trennt die Felder nach ihrem Namen, ohne einen fremden Namen je zuzuweisen. */
function splitFields(fields: Record<string, unknown>, fits: (name: string) => boolean) {
  const dropped = Object.keys(fields).filter((name) => !fits(name))
  return { fit: Object.fromEntries(Object.entries(fields).filter(([name]) => fits(name))), dropped }
}

/**
 * Ein Checkpoint ohne nicht erlaubte Namen. Der Fokus ist die ID eines Elements, die das SDK selbst ergänzt: Passt sie
 * nicht, fällt nur der Anker weg, kein Wert des Nutzers.
 */
function splitCheckpoint(checkpoint: Record<string, unknown>): { fit: Record<string, unknown>; dropped: string[] } {
  const { fit: state, dropped } = splitFields(checkpoint, isStateField)
  if (!v.is(v.optional(localIdSchema), state['focus'])) delete state['focus']
  if (!isRecord(state['values'])) return { fit: state, dropped }
  const values = splitFields(state['values'], isFieldName)
  return { fit: { ...state, values: values.fit }, dropped: [...dropped, ...values.dropped] }
}

/** Die Nachricht ohne die Felder, deren Name nicht erlaubt ist, und diese Namen. */
function splitMessage(raw: unknown): { message: unknown; dropped: string[] } {
  if (!isRecord(raw) || raw['v'] !== 1) return { message: raw, dropped: [] }
  const { kind, request, checkpoint } = raw
  if (kind === 'request' && isRecord(request)) {
    const { fit, dropped } = splitFields(request, isFieldName)
    return { message: { ...raw, request: fit }, dropped }
  }
  if (kind !== 'checkpoint' || !isRecord(checkpoint)) return { message: raw, dropped: [] }
  const { fit, dropped } = splitCheckpoint(checkpoint)
  return { message: { ...raw, checkpoint: fit }, dropped }
}

/** Der Vorschlag einer Nachricht, deren Feldnamen erlaubt sind; `undefined`, wenn sonst etwas nicht passt. */
function proposalOf(raw: unknown): GuestProposal | undefined {
  const read = v.safeParse(messageSchema, raw)
  if (!read.success) return undefined
  if (read.output.kind === 'selection') return { kind: 'selection', ...read.output.selection }
  if (read.output.kind === 'checkpoint') {
    const state = readGuestState(read.output.checkpoint)
    return state && { kind: 'checkpoint', state }
  }
  const { action, ...data } = read.output.request
  return v.is(localIdSchema, action) ? { kind: 'request', action, data } : undefined
}

/** Ein Vorschlag aus dem Text der Bindung, geprüft; `undefined` für alles andere, auch bei einem fremden Feldnamen. */
export function readGuestMessage(text: unknown): GuestProposal | undefined {
  const raw = jsonOf(text)
  return splitMessage(raw).dropped.length > 0 ? undefined : proposalOf(raw)
}

/**
 * Was der Rückweg zu einer Nachricht weitergibt (Ticket 83): den Vorschlag, und zu nicht erlaubten Feldnamen zuerst
 * deren Namen für die Meldung im Rahmen; die übrigen Felder gelten weiter.
 */
export function guestProposalsOf(text: unknown): GuestProposal[] {
  const { message, dropped } = splitMessage(jsonOf(text))
  const proposal = proposalOf(message)
  return [
    ...(dropped.length > 0 ? [{ kind: 'dropped' as const, fields: dropped }] : []),
    ...(proposal ? [proposal] : [])
  ]
}

/** So viele Nachrichten hält das SDK höchstens, solange die Bindung noch fehlt. */
const MAX_QUEUED = 16

/**
 * Das SDK im Gast: `minimap` mit `select`, `request`, `saveState`,
 * `restoreState` und `response` (Ticket 35), eingefroren. Es steht als erstes Skript in jeder HTML-Datei
 * des Pakets (`withGuestSdk`), vor den Skripten der Seite. Die Bindung legt der
 * Debugger an; im ersten Dokument kommt sie unter Umständen erst nach den
 * ersten Skripten. Bis dahin hält das SDK wenige Nachrichten und versucht es
 * einige Sekunden lang wieder; ohne Bindung (gelöster Debugger) geht nichts
 * hinaus. `saveState` ergänzt ohne eigenen Fokusanker die ID des fokussierten
 * Elements; ein mitgegebener Checkpoint (`restored`) gibt beim Laden seinem
 * Fokusanker den Fokus. `response(id)` gibt die Antwort aus `responses` zur
 * Anfrage `id` als Kopie, ohne Eintrag `{ ok: false, reason: 'not-granted' }`. `file(id)` gibt ebenso den
 * freigegebenen Projektinhalt `id` (Ticket 19, `SharedCopy`) mit `ok: true`, ohne Freigabe `not-granted`, eine
 * freigegebene Kopie, die nicht als Text kommt, mit ihrem Grund (`too-large`, `not-text`).
 */
export function guestSdkSource(
  restored?: SavedGuestState,
  responses?: Readonly<Record<string, NetworkResult>>,
  files?: Readonly<Record<string, SharedCopy>>
): string {
  // Als JSON-Literal ohne `<`: So beendet kein Wert das umgebende `<script>`.
  const kept = JSON.stringify(restored ?? null).replaceAll('<', '\\u003c')
  const answers = JSON.stringify(responses ?? {}).replaceAll('<', '\\u003c')
  const copies = JSON.stringify(files ?? {}).replaceAll('<', '\\u003c')
  return `(() => {
  if ('minimap' in globalThis) return
  const queue = []
  let waiting = false
  const restored = ${kept}
  const responses = ${answers}
  const files = ${copies}
  const flush = () => {
    const send = globalThis[${JSON.stringify(BRIDGE_BINDING)}]
    if (typeof send !== 'function') return false
    while (queue.length > 0) {
      try { send(queue.shift()) } catch {}
    }
    return true
  }
  const retry = (left) => {
    waiting = !flush() && left > 0
    if (waiting) setTimeout(() => retry(left - 1), 100)
    else queue.length = 0
  }
  const post = (message) => {
    if (queue.length >= ${MAX_QUEUED}) return
    queue.push(JSON.stringify(message))
    if (!flush() && !waiting) retry(50)
  }
  const doc = () => (typeof document === 'object' && document) || undefined
  const focused = () => {
    const id = doc()?.activeElement?.id
    return typeof id === 'string' && id !== '' ? id : undefined
  }
  const saveState = (state) => {
    const focus = state && typeof state === 'object' && !('focus' in state) ? focused() : undefined
    post({ v: 1, kind: 'checkpoint', checkpoint: focus ? { ...state, focus } : state })
  }
  const minimap = Object.freeze({
    select: (selection) => void post({ v: 1, kind: 'selection', selection }),
    request: (request) => void post({ v: 1, kind: 'request', request }),
    saveState: (state) => void saveState(state),
    restoreState: () => Promise.resolve(restored === null ? null : JSON.parse(JSON.stringify(restored))),
    response: (id) =>
      Promise.resolve(
        typeof id === 'string' && Object.hasOwn(responses, id)
          ? JSON.parse(JSON.stringify(responses[id]))
          : { ok: false, reason: 'not-granted' }
      ),
    file: (id) =>
      Promise.resolve(
        typeof id !== 'string' || !Object.hasOwn(files, id)
          ? { ok: false, reason: 'not-granted' }
          : files[id].unavailable
            ? { ok: false, reason: files[id].unavailable }
            : { ok: true, ...JSON.parse(JSON.stringify(files[id])) }
      )
  })
  Object.defineProperty(globalThis, 'minimap', { value: minimap, enumerable: false, writable: false, configurable: false })
  const anchor = restored && restored.focus
  const page = doc()
  if (!anchor || !page) return
  const focus = () => page.getElementById?.(anchor)?.focus?.()
  if (page.readyState === 'loading') page.addEventListener('DOMContentLoaded', focus, { once: true })
  else focus()
})()`
}

/** Das SDK ohne Checkpoint, für einen Gast, der noch nichts gemeldet hat. */
export const GUEST_SDK_SOURCE = guestSdkSource()

/** Ein `<!doctype …>` am Anfang, mit BOM und Leerraum davor. */
const DOCTYPE = /^\uFEFF?\s*<!doctype[^>]*>/i

/**
 * Das HTML einer Seite des Pakets mit dem SDK als erstem Skript, nach einem Doctype (kein Quirks-Modus);
 * mit `restored` gibt `restoreState` diesen Checkpoint zurück (Ticket 09), mit `responses` gibt `response` die
 * Antworten der freigegebenen Netzaufrufe (Ticket 35), mit `files` gibt `file` die freigegebenen Projektinhalte
 * (Ticket 19).
 */
export function withGuestSdk(
  html: string,
  restored?: SavedGuestState,
  responses?: Readonly<Record<string, NetworkResult>>,
  files?: Readonly<Record<string, SharedCopy>>
): string {
  const source = restored || responses || files ? guestSdkSource(restored, responses, files) : GUEST_SDK_SOURCE
  const sdk = `<script>${source}</script>`
  const doctype = DOCTYPE.exec(html)?.[0] ?? ''
  return doctype + sdk + html.slice(doctype.length)
}
