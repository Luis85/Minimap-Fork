/**
 * Beobachtet je Abonnement die Rückmeldungen unter `.minimap/studio/notes/` im
 * Ordner des Fensters (design-studio/15, S8) und meldet jeden neuen Stand als
 * `studioNotes.snapshot` (Rezept `docs/howto/beobachtetes-ding.md`). Tiefe 0,
 * gesammelt wird etwa 200 ms; es zählen nur Namen nach dem ID-Muster, Temp-Dateien
 * der App (`.<name>.minimap-<hex>.tmp`) und von Editoren (`~`, `.tmp~`) nicht.
 */
import { basename, join } from 'node:path'
import type { AbsolutePath } from '../../shared/brands'
import { NOTE_FILE, type NotesSnapshot } from '../../shared/studio/note'
import { follow } from '../../shared/util/follow'
import type { Disposable } from '../ports/disposable'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { FileWatch, FileWatcher, WatchEvent } from '../ports/file-watcher'
import type { Logger } from '../ports/logger'
import { createNotesReader, NOTES_FOLDER, type ReadNotes } from './notes'

/** So lange sammelt die App Änderungen, bevor sie neu liest (Spike 07 §3.3: jede Speicherart in einem Lesen). */
export const NOTES_COLLECT_MS = 200
const HOLD_MS = 1_000

/** Zählt ein Ereignis an diesem Pfad? Nur Rückmeldungen nach dem ID-Muster und der Ordner selbst. */
export function countsForNotes(folder: string, path: string): boolean {
  return path === folder || NOTE_FILE.test(basename(path))
}

const sameNotes = (a: ReadNotes, b: ReadNotes): boolean => JSON.stringify(a) === JSON.stringify(b)

interface NotesWatchParts {
  files: EnvironmentFiles
  watcher: FileWatcher
  log: Pick<Logger, 'error'>
  send(snapshot: NotesSnapshot): void
  fail(): void
  /** Wartet zwischen zwei Leseversuchen; im Test sofort. */
  wait?: (ms: number) => Promise<void>
}

class NotesObservation implements Disposable {
  private readonly environment: AbsolutePath
  private watch: FileWatch | undefined
  private closed = false
  private readonly reader: ReturnType<typeof createNotesReader>
  private readonly snapshot = follow<ReadNotes>({
    read: () => this.read(),
    same: sameNotes,
    publish: (shown, revision) => {
      this.parts.send({ ...shown, revision })
    },
    collectMs: NOTES_COLLECT_MS,
    holdMs: HOLD_MS,
    failed: (error) => {
      this.parts.log.error('Rückmeldungen melden', error)
      this.parts.fail()
    }
  })

  private readonly parts: NotesWatchParts
  constructor(environment: AbsolutePath, parts: NotesWatchParts) {
    this.environment = environment
    this.parts = parts
    this.reader = createNotesReader({ files: parts.files, ...(parts.wait && { wait: parts.wait }) })
  }

  start(): void {
    const environment = this.environment
    const folder = join(environment, ...NOTES_FOLDER.split('/'))
    this.watch = this.parts.watcher.watch(
      folder,
      { depth: 0 },
      (event: WatchEvent) => {
        if (event.kind === 'error') this.parts.log.error(`Beobachten von ${folder}`, event.message)
        else if (event.kind === 'rescan' || (event.kind === 'touched' && countsForNotes(folder, event.path)))
          this.snapshot.touch()
      },
      { environment, owner: 'studio.notes' }
    )
    void this.snapshot.refresh()
  }

  refresh(): Promise<void> {
    return this.closed ? Promise.resolve() : this.snapshot.now()
  }

  private async read(): Promise<ReadNotes> {
    const environment = this.environment
    return this.reader.read(environment)
  }

  dispose(): void {
    this.closed = true
    this.snapshot.close()
    this.watch?.close()
    this.watch = undefined
  }
}

// Die Lebensdauer des Wächters ist die seines Abonnements, auch ohne Fenster.
export function createNotesWatch(environment: AbsolutePath, parts: NotesWatchParts) {
  const observation = new NotesObservation(environment, parts)
  observation.start()
  return observation
}
