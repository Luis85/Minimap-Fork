/**
 * Bewahrt die Laufzeiten der Checks auf diesem Rechner auf (checks/07): in den Daten der Erweiterung, nie im Repository.
 * Das Journal behält beendete Läufe nur eine Zeit lang; hier bleibt von jedem eine kleine Zeile. Je Ordner steht ein
 * Eintrag unter dessen Pfad, der ihn noch einmal nennt, damit die Regel für verschwundene Ordner ihn findet (ADR 0048).
 */
import {
  hasResult,
  readMeasurements,
  readOrigins,
  settled,
  type Measurement,
  type RunOrigin
} from '../../shared/checks/measurements'
import { asObject } from '../../shared/util/as-object'
import { createSerially } from '../../shared/util/serially'

/** Die Daten der Erweiterung (`api.data`), höchstens 1 MB: ein JSON-Objekt, das jedes Speichern ganz ersetzt. */
interface ExtensionData {
  loadData(): Promise<{ readonly data: Readonly<Record<string, unknown>> } | { readonly reason: string }>
  saveData(data: Readonly<Record<string, unknown>>): Promise<{ readonly saved: true } | { readonly reason: string }>
}

/** So viele Läufe bleiben über alle Ordner; danach gehen die ältesten. */
const KEPT = 2500
/** So viele Stände von Hand gestarteter Läufe bleiben je Ordner. */
const KEPT_ORIGINS = 500

interface Folder {
  readonly folder: string
  readonly runs: readonly Measurement[]
  readonly origins: readonly RunOrigin[]
}

function folderOf(all: Readonly<Record<string, unknown>>, root: string): Folder {
  const found = asObject(Object.hasOwn(all, root) ? all[root] : undefined)
  if (found['folder'] !== root) return { folder: root, runs: [], origins: [] }
  return { folder: root, runs: readMeasurements(found['runs']), origins: readOrigins(found['origins']) }
}

/** Entfernt über alle Ordner die ältesten Läufe. */
function bounded(folders: readonly Folder[], kept: number): Folder[] {
  const times = folders.flatMap(({ runs }) => runs.map(({ startedAt }) => startedAt)).toSorted((a, b) => b - a)
  const oldest = times.length > kept ? times[kept - 1]! : 0
  return folders.map((one) => ({
    ...one,
    runs: one.runs.filter(({ startedAt }) => startedAt >= oldest),
    origins: one.origins.slice(-KEPT_ORIGINS)
  }))
}

const added = <T extends { run: string }>(list: readonly T[], one: T) => [
  ...list.filter(({ run }) => run !== one.run),
  one
]

export function createMeasurements(data: () => ExtensionData, kept = KEPT) {
  const serially = createSerially()
  const load = async () => {
    const read = await data().loadData()
    return 'reason' in read ? undefined : read.data
  }
  /** `false`: nicht gespeichert. Nicht lesbar heißt nicht leer, darum ersetzt es dann nichts. */
  function change(root: string, next: (folder: Folder) => Folder): Promise<boolean> {
    return serially('data', async () => {
      const all = await load()
      if (!all) return false
      const others = Object.keys(all).filter((key) => key !== root)
      const folders = bounded([...others.map((key) => folderOf(all, key)), next(folderOf(all, root))], kept)
      const saved = await data().saveData(Object.fromEntries(folders.map((one) => [one.folder, one])))
      return 'saved' in saved
    }).catch(() => false)
  }
  return {
    /** Ein eingetragenes Ergebnis bleibt; ersetzt wird nur, was keines hatte. */
    add: (root: string, one: Measurement) =>
      change(root, (all) =>
        all.runs.some((known) => known.run === one.run && hasResult(known))
          ? all
          : { ...all, runs: added(all.runs, one) }
      ),
    /** Der Stand des Ordners, bevor der Lauf begann. */
    begun: (root: string, one: RunOrigin) => change(root, (all) => ({ ...all, origins: added(all.origins, one) })),
    /** `undefined`: gerade nicht lesbar. */
    read: (root: string): Promise<{ runs: Measurement[]; origins: readonly RunOrigin[] } | undefined> =>
      serially('data', async () => {
        const all = await load()
        if (!all) return undefined
        const { runs, origins } = folderOf(all, root)
        return { runs: settled(runs, origins), origins }
      }).catch(() => undefined)
  }
}
export type Measurements = ReturnType<typeof createMeasurements>
