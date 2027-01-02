/**
 * Beobachtet je Abonnement die Ablage des Studios im Ordner des Fensters (S8)
 * und die Clickdummies unter `.scratch/`, und meldet jeden neuen Stand als
 * `studio.snapshot` (Rezept `docs/howto/beobachtetes-ding.md`). Die Ablage in
 * Worktrees beobachtet es nicht: Ihre Kopien zählen nicht. Nur die Clickdummies
 * im Worktree der Session eines Prototyps ohne Quelle, damit er seine Quelle
 * bekommt (`adopt.ts`).
 */
import { join } from 'node:path'
import type { AbsolutePath } from '../../shared/brands'
import type { StudioSnapshot } from '../../shared/studio/model'
import { CLICKDUMMY_FILE, CLICKDUMMY_FOLDER, CLICKDUMMY_ROOT } from '../../shared/studio/clickdummy'
import { follow } from '../../shared/util/follow'
import type { Disposable } from '../ports/disposable'
import type { EnvironmentFiles } from '../ports/environment-files'
import { watchApart, type FileWatch, type FileWatcher, type WatchEvent, type WatchRule } from '../ports/file-watcher'
import type { Logger } from '../ports/logger'
import { createAdoption } from './adopt'
import type { StudioAssignments } from '../ports/studio-profile'
import { STUDIO_FOLDER } from '../../shared/studio/folder'
import { readStudio } from './read'
import type { StudioSources } from './sources'

/** So lange sammelt die App Änderungen, bevor sie neu liest. */
const COLLECT_MS = 150
/** So lange darf ein Stand höchstens zurückgehalten werden, während sich ständig etwas ändert. */
const HOLD_MS = 1_000

type Shown = Omit<StudioSnapshot, 'revision'>

/** Ein Stand gleicht dem vorigen, wenn er als Daten gleich ist (klein, selten). */
const sameStudio = (a: Shown, b: Shown): boolean => JSON.stringify(a) === JSON.stringify(b)

interface StudioWatchParts {
  files: EnvironmentFiles
  watcher: FileWatcher
  assignments: Pick<StudioAssignments, 'of'>
  /** Der Arbeitsordner der Session eines Prototyps (S12), für seine Quelle aus „Prototyp erstellen“. */
  sources?: Pick<StudioSources, 'fileRoot'>
  log: Pick<Logger, 'error'>
  send(snapshot: StudioSnapshot): void
  fail(): void
}

/** Nur die Clickdummies unter `.scratch/`, nicht der Rest des Ordners. */
const CLICKDUMMIES_RULE: WatchRule = {
  depth: 3,
  keep: [
    { depth: 1, name: CLICKDUMMY_FOLDER },
    { depth: 3, name: CLICKDUMMY_FILE }
  ]
}

class StudioObservation implements Disposable {
  private readonly environment: AbsolutePath
  private watches: FileWatch[] = []
  /** Die `.scratch/` in Worktrees von Sessions, je Ordner. */
  private readonly worktrees = new Map<string, FileWatch>()
  private closed = false
  private readonly snapshot = follow<Shown>({
    read: () => this.read(),
    same: sameStudio,
    publish: (shown, revision) => {
      this.parts.send({ ...shown, revision })
    },
    collectMs: COLLECT_MS,
    holdMs: HOLD_MS,
    failed: (error) => {
      this.parts.log.error('Studio melden', error)
      this.parts.fail()
    }
  })

  private readonly parts: StudioWatchParts
  private readonly adoption
  constructor(environment: AbsolutePath, parts: StudioWatchParts) {
    this.environment = environment
    this.parts = parts
    this.adoption = parts.sources && createAdoption({ files: parts.files, sources: parts.sources })
  }

  private changed(path: string) {
    return (event: WatchEvent) => {
      if (event.kind === 'error') this.parts.log.error(`Beobachten von ${path}`, event.message)
      else if (event.kind !== 'ready') this.snapshot.touch()
    }
  }

  /** Beobachtet die Clickdummies genau dieser Worktrees. */
  private watchWorktrees(roots: readonly string[]): void {
    for (const [root, watch] of this.worktrees)
      if (!roots.includes(root)) {
        watch.close()
        this.worktrees.delete(root)
      }
    for (const root of roots) {
      if (this.worktrees.has(root)) continue
      const scratch = join(root, CLICKDUMMY_ROOT)
      this.worktrees.set(root, watchApart(this.parts.watcher, root, scratch, CLICKDUMMIES_RULE, this.changed(scratch)))
    }
  }

  start(): void {
    const environment = this.environment
    const studioFolder = join(environment, ...STUDIO_FOLDER.split('/'))
    const scratch = join(environment, CLICKDUMMY_ROOT)
    this.watches = [
      this.parts.watcher.watch(studioFolder, { depth: 1 }, this.changed(studioFolder), {
        environment,
        owner: 'studio.prototypes'
      }),
      this.parts.watcher.watch(scratch, CLICKDUMMIES_RULE, this.changed(scratch), {
        environment,
        owner: 'studio.clickdummies'
      })
    ]
    void this.snapshot.refresh()
  }

  /** Nach einem eigenen Schreiben oder einer neuen Zuordnung gleich neu lesen. */
  refresh(): Promise<void> {
    return this.closed ? Promise.resolve() : this.snapshot.now()
  }

  private async read(): Promise<Shown> {
    const environment = this.environment
    const read = () => readStudio(this.parts.files, environment, this.parts.assignments.of(environment))
    const shown = await read()
    if (!this.adoption || this.closed) return shown
    const adopted = await this.adoption.adopt(environment, shown.prototypes)
    if (!this.closed) this.watchWorktrees(this.adoption.roots(environment))
    return adopted ? read() : shown
  }

  dispose(): void {
    this.closed = true
    this.snapshot.close()
    for (const watch of this.watches) watch.close()
    this.watches = []
    this.watchWorktrees([])
  }
}

// Die Lebensdauer des Wächters ist die seines Abonnements, auch ohne Fenster.
export function createStudioWatch(environment: AbsolutePath, parts: StudioWatchParts) {
  const observation = new StudioObservation(environment, parts)
  observation.start()
  return observation
}
