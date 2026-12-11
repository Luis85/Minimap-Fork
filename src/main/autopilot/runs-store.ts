/**
 * Der Verlauf der Läufe je Ordner (always-on-agents/07, Spec Q21, Q22): lokal
 * in `userData/autopilot-runs.json`, ein Schlüssel je Umgebung (`folderKey`)
 * mit der Liste der Läufe, die ältesten zuerst, höchstens `MAX_RUNS`. Eigene
 * Datei, damit `autopilot.json` klein bleibt. Gelesen mit `readAutopilotRuns`
 * (ungültige Einträge fallen weg, eine ungültige Datei gilt als leer). Die
 * Struktur steht in der Spec unter „Verlauf der Läufe (Schnittstelle)“.
 */
import { readAutopilotRuns, type AutopilotRun } from '../../shared/autopilot/runs'
import { folderKey, type PathPlatform } from '../../shared/path-containment'
import { asObject } from '../../shared/util/as-object'
import { APP_FILES, type AppData } from '../ports/app-data'
import type { Logger } from '../ports/logger'

export function createRunsStore(appData: AppData, log: Pick<Logger, 'error'>, platform: PathPlatform) {
  const keyOf = (environmentPath: string): string => folderKey(environmentPath, platform)
  const of = (all: unknown, key: string): AutopilotRun[] => readAutopilotRuns(asObject(all)[key])

  /** Die Läufe des Ordners; leer ohne Datei oder wenn sie nicht lesbar ist. */
  function runs(environmentPath: string): AutopilotRun[] {
    try {
      return of(appData.read(APP_FILES.autopilotRuns), keyOf(environmentPath))
    } catch (error) {
      log.error('autopilot.runs.read', error)
      return []
    }
  }

  /**
   * Ändert die Läufe des Ordners mit `change` (eine reine Funktion, die ohne
   * Änderung dieselbe Liste zurückgibt); ohne Änderung schreibt sie nichts.
   * Scheitert das Schreiben, steht es im Protokoll.
   */
  function update(environmentPath: string, change: (runs: readonly AutopilotRun[]) => readonly AutopilotRun[]): void {
    const before = runs(environmentPath)
    if (change(before) === before) return
    const key = keyOf(environmentPath)
    try {
      appData.update(APP_FILES.autopilotRuns, (current) => {
        const all = asObject(current)
        return { ...all, [key]: readAutopilotRuns(change(of(all, key))) }
      })
    } catch (error) {
      log.error('autopilot.runs.write', error)
    }
  }

  return { runs, update }
}

export type RunsStore = ReturnType<typeof createRunsStore>
