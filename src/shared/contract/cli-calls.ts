/**
 * Vertrag der CLI-Aufrufe (cli-aufrufe/08, ADR 0045): die Vorschau eines Wegs mit seinen Abweichungen, Ändern und
 * Zurücksetzen je Wert, je Teil, je Weg und je Anbieter; dazu die Abbildung der Profile (cli-aufrufe/29) mit Ändern und
 * Zurücksetzen je Wert, je Profil und aller Profile eines Wegs. Nur ein Fenster darf sie rufen (ohne `clients`): Sonst könnte ein
 * Agent mit „Steuern“, eine Erweiterung oder die CLI `minimap` seine eigene Isolation lockern. Das gewählte Programm je
 * Anbieter steht weiter in `providers.executable` (cli-aufrufe/07).
 */
import * as v from 'valibot'
import { CLI_CALL_PATHS } from '../cli-calls/catalog'
import { PROFILE_CONSEQUENCES } from '../cli-calls/profile-loosening'
import { CLI_CALL_REASONS, PROFILE_IDS } from '../cli-calls/types'
import { event, request } from './define'

const MAX_ITEMS = 64
const MAX_TEXT = 8192

const pathId = v.picklist(CLI_CALL_PATHS.map((path) => path.id))
const profileId = v.picklist(PROFILE_IDS)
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

/** Die gespeicherten Abweichungen eines Wegs, wie `PathOverrides`; `profiles` je Profil und Eintrag. */
const overrides = v.object({
  entries: v.optional(v.record(v.string(), callValue)),
  extra: v.optional(v.array(v.string())),
  env: v.optional(v.array(variable)),
  profiles: v.optional(v.record(v.string(), v.record(v.string(), callValue)))
})

/** Ein Wert der Abbildung: Wert oder Quelle („Nutzerregeln“). */
const mapped = v.union([callValue, v.object({ source: v.literal('user-rules') })])

/** Die Abbildung der Profile, wie `ProfilePreview` (`shared/cli-calls/profile-preview.ts`). */
const profiles = v.array(
  v.object({
    profile: profileId,
    warns: v.boolean(),
    locked: v.boolean(),
    rows: v.array(
      v.object({
        entry: v.string(),
        label: v.optional(v.string()),
        shell: v.boolean(),
        default: mapped,
        value: mapped,
        state: v.picklist(['default', 'changed', 'locked']),
        loosens: v.optional(v.picklist(PROFILE_CONSEQUENCES))
      })
    )
  })
)

/** Die Vorschau, wie `CallPreview` (`shared/cli-calls/preview.ts`). */
const preview = v.object({
  path: v.string(),
  args: v.array(v.string()),
  env: v.array(v.object({ name: v.string(), value: v.string(), secret: v.boolean(), fixed: v.boolean() })),
  inherits: v.union([v.literal('all'), v.literal('none'), v.array(v.string())]),
  stdin: v.string(),
  rpc: v.optional(v.record(v.string(), v.string())),
  // Zusätze mit einer Variable, die der Weg nicht kennt (cli-aufrufe/35, Q26).
  unavailable: v.optional(
    v.object({ reason: v.picklist(CLI_CALL_REASONS), extra: v.array(v.number()), env: v.array(v.string()) })
  )
})

const done = v.object({ saved: v.literal(true) })
// `unsaved`: Die Datei ist von einer neueren Fassung oder nicht schreibbar.
const refused = v.object({ reason: v.picklist([...CLI_CALL_REASONS, 'unsaved']) })

const change = v.variant('part', [
  v.object({ part: v.literal('entry'), entry: text, value: callValue }),
  v.object({ part: v.literal('extra'), args: words }),
  v.object({ part: v.literal('env'), variables }),
  v.object({ part: v.literal('profile'), profile: profileId, entry: text, value: callValue })
])

const reset = v.variant('scope', [
  v.object({ scope: v.literal('entry'), path: pathId, entry: text }),
  v.object({ scope: v.literal('profile-entry'), path: pathId, profile: profileId, entry: text }),
  v.object({ scope: v.literal('profile'), path: pathId, profile: profileId }),
  v.object({ scope: v.picklist(['extra', 'env', 'profiles', 'path']), path: pathId }),
  v.object({ scope: v.literal('provider'), provider })
])

export const cliCalls = {
  /**
   * Der Aufruf eines Wegs, wie er beim nächsten Start läuft, mit seinen gespeicherten Abweichungen; mit `profile` der
   * Aufruf dieses Profils. `profiles`: die Abbildung je Profil mit Zustand, Folge und Warnung.
   */
  preview: request('cli-calls.preview', {
    in: v.object({ path: pathId, profile: v.optional(profileId), shell: v.optional(v.boolean()) }),
    out: v.union([v.object({ preview, overrides, profiles }), v.object({ reason: v.picklist(CLI_CALL_REASONS) })]),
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
