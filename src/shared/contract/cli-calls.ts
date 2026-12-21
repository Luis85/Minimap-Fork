/**
 * Vertrag der CLI-Aufrufe (cli-aufrufe/08, ADR 0045): die Vorschau eines Wegs mit seinen Abweichungen, Ändern und
 * Zurücksetzen je Wert, je Teil, je Weg und je Anbieter. Nur ein Fenster darf sie rufen (ohne `clients`): Sonst könnte ein
 * Agent mit „Steuern“, eine Erweiterung oder die CLI `minimap` seine eigene Isolation lockern. Das gewählte Programm je
 * Anbieter steht weiter in `providers.executable` (cli-aufrufe/07).
 */
import * as v from 'valibot'
import { CLI_CALL_PATHS } from '../cli-calls/catalog'
import { CLI_CALL_REASONS } from '../cli-calls/types'
import { event, request } from './define'

const MAX_ITEMS = 64
const MAX_TEXT = 8192

const pathId = v.picklist(CLI_CALL_PATHS.map((path) => path.id))
const provider = v.picklist(['claude', 'codex', 'antigravity', 'minimap'])
const text = v.pipe(v.string(), v.maxLength(MAX_TEXT))
const words = v.pipe(v.array(text), v.maxLength(MAX_ITEMS))
const callValue = v.union([
  v.literal('present'),
  v.literal('absent'),
  v.object({ value: text }),
  v.object({ value: words })
])
const variable = v.object({
  name: v.pipe(v.string(), v.maxLength(256)),
  value: text,
  secret: v.optional(v.literal(true))
})
const variables = v.pipe(v.array(variable), v.maxLength(MAX_ITEMS))

/** Die gespeicherten Abweichungen eines Wegs, wie `PathOverrides`. */
const overrides = v.object({
  entries: v.optional(v.record(v.string(), callValue)),
  extra: v.optional(v.array(v.string())),
  env: v.optional(v.array(variable))
})

/** Die Vorschau, wie `CallPreview` (`shared/cli-calls/preview.ts`). */
const preview = v.object({
  path: v.string(),
  args: v.array(v.string()),
  env: v.array(v.object({ name: v.string(), value: v.string(), secret: v.boolean(), fixed: v.boolean() })),
  inherits: v.union([v.literal('all'), v.literal('none'), v.array(v.string())]),
  stdin: v.string(),
  rpc: v.optional(v.record(v.string(), v.string()))
})

const done = v.object({ saved: v.literal(true) })
// `unsaved`: Die Datei ist von einer neueren Fassung oder nicht schreibbar.
const refused = v.object({ reason: v.picklist([...CLI_CALL_REASONS, 'unsaved']) })

const change = v.variant('part', [
  v.object({ part: v.literal('entry'), entry: text, value: callValue }),
  v.object({ part: v.literal('extra'), args: words }),
  v.object({ part: v.literal('env'), variables })
])

const reset = v.variant('scope', [
  v.object({ scope: v.literal('entry'), path: pathId, entry: text }),
  v.object({ scope: v.picklist(['extra', 'env', 'path']), path: pathId }),
  v.object({ scope: v.literal('provider'), provider })
])

export const cliCalls = {
  /** Der Aufruf eines Wegs, wie er beim nächsten Start läuft, mit seinen gespeicherten Abweichungen. */
  preview: request('cli-calls.preview', {
    in: v.object({ path: pathId }),
    out: v.union([v.object({ preview, overrides }), v.object({ reason: v.picklist(CLI_CALL_REASONS) })]),
    reads: true
  }),
  setOverride: request('cli-calls.overrides.set', {
    in: v.object({ path: pathId, change }),
    out: v.union([done, refused])
  }),
  resetOverride: request('cli-calls.overrides.reset', { in: reset, out: v.union([done, refused]) }),
  /** Abweichungen haben sich geändert (auch aus einem anderen Fenster); sie wirken auf den nächsten Start. */
  changed: event('cli-calls.changed', v.object({ paths: v.array(v.string()) }))
}
