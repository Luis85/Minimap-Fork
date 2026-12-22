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
  /** Kein Wert einstellbar (`read-only`, Codex-RPC, Ollama, `claude.background`). */
  readonly locked: boolean
  readonly rows: readonly ProfileRowPreview[]
}

/** Die gespeicherte Abweichung einer Zeile, wenn sie wirkt. */
function usableOverride(id: string, row: ProfileEntry, overrides: PathOverrides): CallValue | undefined {
  const changed = overrides.profiles?.[row.profile]?.[row.entry]
  if (changed === undefined) return undefined
  return profileEntryProblem(id, row.profile, row.entry, changed) === undefined ? changed : undefined
}

function stateOf(row: ProfileEntry, changed: CallValue | undefined): ProfileRowPreview['state'] {
  if (row.role === 'protocol' || row.profile === 'read-only') return 'locked'
  return changed === undefined ? 'default' : 'changed'
}

function rowPreview(id: string, row: ProfileEntry, entries: readonly CallEntry[], overrides: PathOverrides) {
  const label = entries.find((entry) => entry.id === row.entry)?.label
  const changed = usableOverride(id, row, overrides)
  // Die Folge steht an der Zeile ohne `shell`; die mit `shell` trägt dieselbe Abweichung.
  const loosens = changed && !row.shell ? profileLoosening(id, row.profile, row.entry, changed) : undefined
  return {
    entry: row.entry,
    ...(label && { label }),
    shell: !!row.shell,
    default: row.value,
    value: changed ?? row.value,
    state: stateOf(row, changed),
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
