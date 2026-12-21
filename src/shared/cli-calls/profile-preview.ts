/**
 * Die Abbildung der Profile eines Wegs für die Vorschau (cli-aufrufe/29): je Profil seine Werte mit Vorgabe, wirksamem
 * Wert und Zustand (`default`, `changed`, `locked`), die Folge einer Lockerung und die Warnung bei `full`. Die Warnung
 * hängt nur am Profil, nie an einer Abweichung (Q11, Q16). Ollama steht unter `OLLAMA_TABLE`, nur lesend.
 */
import { profileLoosening, type ProfileConsequence } from './profile-loosening'
import { profileEntryProblem, profileTable } from './profile-overrides'
import { offeredProfiles } from './profiles'
import type { CallEntry, CallValue, PathOverrides, ProfileEntry, ProfileId, ProfileSource } from './types'

interface ProfileRowPreview {
  readonly entry: string
  /** Der Name des Eintrags im Katalog der Texte; fehlt ohne Weg (Ollama). */
  readonly label?: CallEntry['label']
  /** Gilt nur mit der Unterwahl `shell`. */
  readonly shell: boolean
  readonly default: CallValue | ProfileSource
  readonly value: CallValue | ProfileSource
  readonly state: 'default' | 'changed' | 'locked'
  readonly loosens?: ProfileConsequence
}

export interface ProfilePreview {
  readonly profile: ProfileId
  /** `full` warnt immer, gleich welche Abweichung. */
  readonly warns: boolean
  /** Kein Wert einstellbar (`read-only`, Codex-RPC, Ollama). */
  readonly locked: boolean
  readonly rows: readonly ProfileRowPreview[]
}

function rowPreview(id: string, row: ProfileEntry, entries: readonly CallEntry[], overrides: PathOverrides) {
  const label = entries.find((entry) => entry.id === row.entry)?.label
  const changed = overrides.profiles?.[row.profile]?.[row.entry]
  const usable = changed !== undefined && profileEntryProblem(id, row.profile, row.entry, changed) === undefined
  const locked = row.role === 'protocol' || row.profile === 'read-only'
  const loosens = usable && !row.shell ? profileLoosening(id, row.profile, row.entry, changed) : undefined
  return {
    entry: row.entry,
    ...(label && { label }),
    shell: row.shell === true,
    default: row.value,
    value: usable ? changed : row.value,
    state: locked ? 'locked' : usable ? 'changed' : 'default',
    ...(loosens && { loosens })
  } satisfies ProfileRowPreview
}

/** Die Profile eines Wegs (oder von Ollama) mit ihren gespeicherten Abweichungen; leer ohne Abbildung. */
export function previewProfiles(id: string, overrides: PathOverrides): ProfilePreview[] {
  const { rows, entries } = profileTable(id)
  return offeredProfiles(rows).map((profile) => {
    const own = rows.filter((row) => row.profile === profile).map((row) => rowPreview(id, row, entries, overrides))
    return {
      profile,
      warns: profile === 'full',
      locked: own.every((row) => row.state === 'locked'),
      rows: own
    }
  })
}
