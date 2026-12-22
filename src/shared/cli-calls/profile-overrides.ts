/**
 * Abweichungen der Profilabbildung (cli-aufrufe/29, ADR 0045, Q16): was ein Profil je Weg setzt, lässt sich in
 * `cli-calls.json` unter `paths.<weg>.profiles.<profil>` ändern oder entfernen. Einstellbar ist nur ein Wert, den das
 * Profil selbst setzt und der `policy` ist: `read-only` nie (Inbox, Studio, Antwort nur lesend und die Regel
 * `readOnly` der Umgebung verlassen sich darauf), Codex-RPC, das Werkzeugangebot von Ollama und der Modus auf `--bg`
 * (Q28) auch nicht (fest in der Abbildung). Speichern, Lesen und Zusammensetzen prüfen mit derselben Regel; die Abweichung gilt für das Profil mit
 * und ohne Unterwahl `shell`.
 */
import { cliCallPath } from './catalog'
import { OLLAMA_PROFILES, profileValues } from './profiles'
import { valueProblem } from './values'
import type {
  CallEntry,
  CallValues,
  ChosenProfile,
  CliCallReason,
  PathOverrides,
  ProfileEntry,
  ProfileId
} from './types'

/** Die Abbildung von Ollama hat keinen Weg mit Prozess; unter dieser Kennung ist sie nur lesend erreichbar. */
export const OLLAMA_TABLE = 'ollama'

interface ProfileTable {
  readonly rows: readonly ProfileEntry[]
  readonly entries: readonly CallEntry[]
}

/** Die Abbildung eines Wegs (oder von Ollama) mit den Einträgen des Wegs; leer ohne Abbildung. */
export function profileTable(id: string): ProfileTable {
  if (id === OLLAMA_TABLE) return { rows: OLLAMA_PROFILES, entries: [] }
  const path = cliCallPath(id)
  return { rows: path?.profiles ?? [], entries: path?.entries ?? [] }
}

/** Die Zeile, an der eine Abweichung gemessen wird: die ohne `shell`, sonst die erste. */
export const baseRow = (own: readonly ProfileEntry[]) => own.find((row) => !row.shell) ?? own[0]

/**
 * Der Grund gegen eine Abweichung eines Werts der Abbildung: `unknown` für einen Weg ohne Abbildung, ein Profil, das
 * er nicht anbietet, oder einen Eintrag, den das Profil nicht setzt; `flag-locked` für `read-only` und feste Werte;
 * sonst die Prüfung der Form gegen den Wert der Abbildung (Nutzerregeln sind JSON-Text).
 */
export function profileEntryProblem(
  id: string,
  profile: ProfileId,
  entry: string,
  value: CallValues[string]
): CliCallReason | 'unknown' | undefined {
  const { rows, entries } = profileTable(id)
  if (!rows.some((row) => row.profile === profile)) return 'unknown'
  if (profile === 'read-only') return 'flag-locked'
  const own = rows.filter((row) => row.profile === profile && row.entry === entry)
  const base = baseRow(own)
  if (!base) return 'unknown'
  if (own.some((row) => row.role === 'protocol')) return 'flag-locked'
  const fallback = typeof base.value === 'object' && 'source' in base.value ? { value: '' } : base.value
  return valueProblem(entries.find((candidate) => candidate.id === entry)?.kind, fallback, value)
}

/**
 * Der Grund, mit dem die Zusammensetzung die Abweichungen eines Profils abweist: `flag-locked` oder `value-invalid`.
 * Eine Abweichung für einen Eintrag, den das Profil nicht mehr setzt, wirkt nicht und ist kein Grund.
 */
export function profileOverridesProblem(
  id: string,
  profile: ProfileId,
  changed: CallValues | undefined
): CliCallReason | undefined {
  for (const [entry, value] of Object.entries(changed ?? {})) {
    const problem = profileEntryProblem(id, profile, entry, value)
    if (problem && problem !== 'unknown') return problem
  }
  return undefined
}

/**
 * Die wirksamen Werte des gewählten Profils eines Wegs: die Abbildung, darüber die gültigen Abweichungen. Für die
 * Zusammensetzung und für die Prüfungen der Adapter (Modus und Werkzeuge im `init` von Claude), damit beide denselben
 * Wert nehmen. `undefined` wie bei `profileValues`.
 */
export function effectiveProfile(
  id: string,
  chosen: ChosenProfile,
  overrides: Pick<PathOverrides, 'profiles'>
): CallValues | undefined {
  const changed = Object.entries(overrides.profiles?.[chosen.id] ?? {}).filter(
    ([entry, value]) => profileEntryProblem(id, chosen.id, entry, value) === undefined
  )
  return profileValues(profileTable(id).rows, chosen, Object.fromEntries(changed))
}
