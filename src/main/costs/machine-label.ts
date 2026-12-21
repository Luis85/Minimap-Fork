/**
 * Bezeichnung und Kennung dieses Rechners für die Momentaufnahme fürs Team (kosten/09), lokal in
 * `machine-label.json` (App-Daten, mit der `version` des Ports): `{ "label": "<Bezeichnung>", "machineId": "<Kennung>" }`.
 * Die Bezeichnung ist vorgegeben der Hostname (`defaultMachineLabel`), der Nutzer kann sie neben „Für das Team
 * speichern“ ändern. Die Kennung entsteht einmal zufällig und bleibt; an ihr erkennt „Für das Team speichern“ die
 * eigene Datei, auch nach einer neuen Bezeichnung oder einem neuen Hostname. Ein ungültiges Feld fällt auf die
 * Vorgabe zurück und wird geschrieben; ist die Datei nicht lesbar oder von einer neueren Fassung, gilt die Vorgabe
 * bis zum nächsten Start, ohne zu schreiben.
 */
import * as v from 'valibot'
import { cleanMachineLabel, defaultMachineLabel, type MachineLabel } from '../../shared/costs/team-snapshot'
import { supplementaryFiles, type SupplementaryData } from '../ports/supplementary-data'
import type { Logger } from '../ports/logger'

const idSchema = v.pipe(v.string(), v.nonEmpty(), v.maxLength(100))

interface MachineLabelParts {
  appData: Pick<SupplementaryData, 'readChecked' | 'update'>
  /** Der Hostname (`HostPlatform.machineName`); wirft er, gilt der Ersatzname. */
  hostname(): string
  /** Eine neue zufällige Kennung. */
  newId(): string
  log: Pick<Logger, 'error'>
}

/** `invalid`: leer oder zu lang; `io`: Schreiben scheiterte. */
type RenameResult = { kind: 'saved'; label: string } | { kind: 'failed'; reason: 'invalid' | 'io' }

export function createMachineLabels({ appData, hostname, newId, log }: MachineLabelParts) {
  let known: MachineLabel | undefined

  function fallbackLabel(): string {
    try {
      return defaultMachineLabel(hostname())
    } catch (error) {
      log.error('Kosten: Rechnername lesen', error)
      return defaultMachineLabel('')
    }
  }

  function write(next: MachineLabel): boolean {
    try {
      appData.update(supplementaryFiles.machineLabel, () => ({ ...next }))
      return true
    } catch (error) {
      log.error('Kosten: Bezeichnung des Rechners speichern', error)
      return false
    }
  }

  function read(): MachineLabel {
    const stored = appData.readChecked(supplementaryFiles.machineLabel)
    const value = stored.ok ? stored.value : undefined
    const label = typeof value?.['label'] === 'string' ? cleanMachineLabel(value['label']) : undefined
    const id = v.safeParse(idSchema, value?.['machineId'])
    const next = { label: label ?? fallbackLabel(), machineId: id.success ? id.output : newId() }
    if (stored.ok && (label === undefined || !id.success)) write(next)
    return next
  }

  /** Bezeichnung und Kennung; beim ersten Mal gelesen und, wenn nötig, angelegt. */
  function current(): MachineLabel {
    known ??= read()
    return known
  }

  return {
    current,
    /** Eine neue Bezeichnung; die Kennung bleibt. */
    rename(text: string): RenameResult {
      const label = cleanMachineLabel(text)
      if (label === undefined) return { kind: 'failed', reason: 'invalid' }
      const next = { ...current(), label }
      if (!write(next)) return { kind: 'failed', reason: 'io' }
      known = next
      return { kind: 'saved', label }
    }
  }
}

export type MachineLabels = ReturnType<typeof createMachineLabels>
