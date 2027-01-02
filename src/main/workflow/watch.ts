/**
 * Beobachtet je Umgebung, was zum Board gehört (workflow-board/71): den Basisordner samt dem in jedem aktiven Worktree,
 * `.minimap/ticket-order.json`, `.minimap/workflow.json` und die Ordner der Session-Vorlagen. Ein Wächter läuft, solange jemand zuhört, gleich wie
 * viele es sind und ob ein Fenster dabei ist; mit dem letzten Zuhörer endet er.
 *
 * Bei einer Rücknahme kennt der Wächter den Pfad, nie den Inhalt. Lesen tut jeder Zuhörer selbst, mit den
 * Dateien, wie sein Aufrufer sie sieht (`board-feed.ts`). Beobachtet wird der Ordner aus der Konfiguration, wie der
 * Besitzer sie liest. Den Stand jeder offenen Umgebung, mit Fenster oder ohne, erfahren andere Teile des Hauptprozesses
 * über `onSnapshot`.
 */
import { join } from 'node:path'
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import { collect } from '../../shared/util/collect'
import { REPO_CONFIG_PATH, type WorkflowSnapshot } from '../../shared/workflow/model'
import { TICKET_ORDER_PATH } from '../../shared/workflow/ticket-order'
import type { TemplateFileOrigin } from '../../shared/workflow/templates'
import { createStateSource } from '../page/state-source'
import type { Connection } from '../ports/connection'
import type { Disposable } from '../ports/disposable'
import { BoardFolders, changedOn, type BoardFolderParts, type BoardTouch as FolderTouch } from './board-folders'
import { repoTemplatesFolder, watchTemplateFolder } from './templates'
import type { FolderMark } from './worktree-copies'

type BoardTouch = FolderTouch | { restored: string }

/** So lange sammelt die App Änderungen, bevor sie neu liest. */
export const COLLECT_MS = 120

interface BoardWatchParts extends BoardFolderParts {
  /** Der Basisordner aus der Konfiguration, wie sie gerade gilt. */
  rootOf(environment: AbsolutePath): Promise<string>
  /** In diesem Worktree der Umgebung hat sich etwas am Board getan. */
  worktreeTouched(environment: AbsolutePath, worktree: string): void
  /** Der Ordner der lokalen Vorlagen, für alle Umgebungen derselbe; ohne nur die der Umgebung. */
  localTemplates?: string | undefined
}

/** Meldungen, deren Quelle nur läuft, solange jemand zuhört. */
interface Topic<Value extends unknown[]> {
  on(listener: (...value: Value) => void): Disposable
  emit(...value: Value): void
  live(): boolean
}

function createTopic<Value extends unknown[]>(start: () => Disposable, idle: () => void = () => {}): Topic<Value> {
  const source = createStateSource<Value>()
  let listening = 0
  let running: Disposable | undefined
  return {
    on(listener) {
      const heard = source.on((...value) => listener(...value))
      listening += 1
      running ??= start()
      let gone = false
      return {
        dispose() {
          if (gone) return
          gone = true
          heard.dispose()
          listening -= 1
          if (listening > 0) return
          running?.dispose()
          running = undefined
          idle()
        }
      }
    },
    emit: (...value) => source.emit(...value),
    live: () => listening > 0
  }
}

/** Die Wächter einer Umgebung, je Thema höchstens einer. */
function watchEnvironment(
  parts: BoardWatchParts,
  environment: AbsolutePath,
  localTemplates: Topic<[]>,
  idle: () => void
) {
  const { watcher, log, rootOf } = parts
  let folders: BoardFolders | undefined

  /** Beobachtet eine einzelne Datei der Umgebung und sammelt, was kurz nacheinander kommt. */
  function watchFile(entry: EntryPath, owner: string, touched: () => void): Disposable {
    const changes = collect(COLLECT_MS, touched, { restart: true })
    const changed = changedOn(`${entry} in ${environment}`, () => changes.touch(), log)
    const watching = watcher.watch(
      join(environment, ...entry.split('/')),
      { depth: 0 },
      // Was zwischen Lesen und Anschluss geschah, meldet der Wächter nicht einzeln: Danach einmal nachlesen.
      (event) => (event.kind === 'ready' ? changes.touch() : changed(event)),
      { environment, owner }
    )
    return {
      dispose() {
        changes.cancel()
        watching.close()
      }
    }
  }

  const config: Topic<[]> = createTopic<[]>(
    () => watchFile(REPO_CONFIG_PATH, 'workflow.config', () => config.emit()),
    idle
  )

  /** Der zuletzt gelesene Basisordner, solange jemand auf ihn oder das Board hört. */
  let shown: string | undefined
  let asked = 0
  async function checkRoot(): Promise<void> {
    const turn = ++asked
    try {
      const next = await rootOf(environment)
      // Eine spätere Frage kennt den neueren Stand; ohne Zuhörer fragt niemand mehr.
      if (turn !== asked || !root.live() || next === shown) return
      const first = shown === undefined
      shown = next
      folders?.show(next)
      if (!first) root.emit(next)
    } catch (error) {
      log.error(`Basisordner lesen in ${environment}`, error)
    }
  }
  const root: Topic<[root: string]> = createTopic<[root: string]>(() => {
    const changed = config.on(() => void checkRoot())
    void checkRoot()
    return {
      dispose() {
        changed.dispose()
        asked += 1
        shown = undefined
      }
    }
  }, idle)

  const board: Topic<[BoardTouch]> = createTopic<[BoardTouch]>(() => {
    const own = new BoardFolders(parts, environment, (touch, worktree) => {
      if (worktree !== undefined) parts.worktreeTouched(environment, worktree)
      board.emit(touch)
    })
    folders = own
    const moved = root.on(() => board.emit('root'))
    const order = watchFile(TICKET_ORDER_PATH, 'workflow.ticket-order', () => board.emit('touched'))
    if (shown !== undefined) own.show(shown)
    return {
      dispose() {
        folders = undefined
        moved.dispose()
        order.dispose()
        own.dispose()
      }
    }
  }, idle)

  const templates: Topic<[]> = createTopic<[]>(() => {
    const own = watchTemplateFolder(repoTemplatesFolder(environment), () => templates.emit(), log, watcher)
    const local = localTemplates.on(() => templates.emit())
    return {
      dispose() {
        own.close()
        local.dispose()
      }
    }
  }, idle)

  return {
    ...{ config, root, board, templates },
    live: () => config.live() || root.live() || board.live() || templates.live(),
    refresh(restored?: string): void {
      if (root.live()) void checkRoot()
      folders?.forgetMarks()
      board.emit(restored === undefined ? 'touched' : { restored })
    },
    markOf: (worktree: string): FolderMark => folders?.markOf(worktree),
    ticketsSame: (): void => board.emit('touched'),
    worktreesChanged(): void {
      folders?.followWorktrees()
      board.emit('touched')
    }
  }
}

/** Wer dem Board einer Umgebung für Fenster folgt, und welche Verbindungen sie gerade zeigen. */
interface SnapshotSpeaker {
  connections(): readonly Connection[]
}

/** Der Leser einer Umgebung ohne Fenster; `running`, solange er liest. */
interface Unattended {
  readonly read: () => Disposable
  running: Disposable | undefined
}

type SnapshotListener = (environment: AbsolutePath, snapshot: WorkflowSnapshot) => void

/** Die Wächter der Boards aller Umgebungen; der Zusammenbau baut sie einmal (architecture/94). */
export function createBoardWatch(sources: Omit<BoardWatchParts, 'worktreeTouched'>) {
  const worktrees = createStateSource<[environment: AbsolutePath, worktree: string]>()
  const parts: BoardWatchParts = { ...sources, worktreeTouched: (...touched) => worktrees.emit(...touched) }
  const snapshots = createStateSource<Parameters<SnapshotListener>>()
  const environments = new Map<string, ReturnType<typeof watchEnvironment>>()
  /** Je Umgebung die Leser für Fenster; nur der erste meldet eine Änderung weiter, sonst käme sie je Leser einmal. */
  const speakers = new Map<AbsolutePath, SnapshotSpeaker[]>()
  const spoken = new WeakSet<SnapshotSpeaker>()
  /** Je Umgebung, wer liest, solange es niemand für ein Fenster tut. */
  const unattended = new Map<AbsolutePath, Unattended>()

  const localTemplates: Topic<[]> = createTopic<[]>(() => {
    const { localTemplates: folder, log, watcher } = parts
    if (folder === undefined) return { dispose: () => {} }
    const watching = watchTemplateFolder(folder, () => localTemplates.emit(), log, watcher)
    return { dispose: () => watching.close() }
  })

  function of(environment: AbsolutePath) {
    const known = environments.get(environment)
    if (known) return known
    const made = watchEnvironment(parts, environment, localTemplates, () => {
      if (!made.live() && environments.get(environment) === made) environments.delete(environment)
    })
    environments.set(environment, made)
    return made
  }

  /** Lässt den Leser ohne Fenster lesen oder ruhen, je nachdem, ob es jemand für ein Fenster tut. */
  function attend(environment: AbsolutePath): void {
    const reader = unattended.get(environment)
    if (!reader) return
    if (speakers.has(environment)) {
      reader.running?.dispose()
      reader.running = undefined
    } else reader.running ??= reader.read()
  }

  return {
    /** Meldet jede mögliche Änderung am Board der Umgebung. */
    onBoard: (environment: AbsolutePath, listener: (touch: BoardTouch) => void) => of(environment).board.on(listener),
    /** Meldet, in welchem Worktree einer Umgebung sich etwas am Board getan haben kann, solange jemand dem Board folgt. */
    onWorktree: (listener: (environment: AbsolutePath, worktree: string) => void) => worktrees.on(listener),
    /** Meldet jede mögliche Änderung der Konfiguration (workflow-board/41). */
    onConfig: (environment: AbsolutePath, listener: () => void) => of(environment).config.on(listener),
    /** Meldet den neuen Basisordner, wenn er wechselt; mit oder ohne Fenster (releases/14). */
    onRoot: (environment: AbsolutePath, listener: (root: string) => void) => of(environment).root.on(listener),
    /** Meldet jede mögliche Änderung der Session-Vorlagen, eigener und lokaler (session-templates/03). */
    onTemplates: (environment: AbsolutePath, listener: () => void) => of(environment).templates.on(listener),

    /** Die aktiven Worktrees der Umgebung haben sich geändert (worktree-management/12). */
    worktreesChanged: (environment: string): void => environments.get(environment)?.worktreesChanged(),
    /** Der Stand des Basisordners in einem Worktree, solange jemand dem Board folgt (`worktree-copies.ts`). */
    markOf: (environment: string, worktree: string): FolderMark => environments.get(environment)?.markOf(worktree),
    /** Nach einem eigenen Schreiben neu lesen, statt auf den Wächter zu warten. */
    refresh: (environment: AbsolutePath, restored?: string): void => environments.get(environment)?.refresh(restored),
    /**
     * Neu ist nur, was nicht in den Tickets steht: was dieser Rechner über Sessions weiß, oder die Folge einzelner
     * Tickets. Mit `refresh` läse jede startende Session alle Worktrees neu, und die App stockte so lange
     * (remote-control/313).
     */
    ticketsSame: (environment: AbsolutePath): void => environments.get(environment)?.ticketsSame(),
    /** Wie `refresh`, für die Umgebung, die diese Verbindung zeigt. */
    refreshWorkflow(connection: Pick<Connection, 'id'>): void {
      for (const [environment, all] of speakers) {
        if (all.some((one) => one.connections().some(({ id }) => id === connection.id)))
          environments.get(environment)?.refresh()
      }
    },
    /** Nach einem eigenen Schreiben der Konfiguration, auch der lokalen, die kein Wächter sieht. */
    configChanged: (environment: AbsolutePath): void => environments.get(environment)?.config.emit(),
    /** Ebenso für die Vorlagen: Lokale gelten in allen Umgebungen, die aus dem Repository nur in dieser. */
    templatesChanged(origin: TemplateFileOrigin, environment: AbsolutePath): void {
      if (origin === 'local') localTemplates.emit()
      else environments.get(environment)?.templates.emit()
    },

    /** Dieser Leser liest ab jetzt für die Fenster der Umgebung; so lange ruht der ohne Fenster (`unattended`). */
    speaks(environment: AbsolutePath, speaker: SnapshotSpeaker): Disposable {
      speakers.set(environment, [...(speakers.get(environment) ?? []), speaker])
      attend(environment)
      return {
        dispose() {
          const rest = (speakers.get(environment) ?? []).filter((one) => one !== speaker)
          if (rest.length > 0) speakers.set(environment, rest)
          else speakers.delete(environment)
          attend(environment)
        }
      }
    },
    /** Ein Leser für Fenster hat einen neuen Stand; sein erster geht immer weiter, denn mit ihm kam ein Fenster dazu. */
    told(environment: AbsolutePath, speaker: SnapshotSpeaker, snapshot: WorkflowSnapshot): void {
      const all = speakers.get(environment) ?? []
      if (!all.includes(speaker) || (spoken.has(speaker) && all[0] !== speaker)) return
      spoken.add(speaker)
      snapshots.emit(environment, snapshot)
    },
    /**
     * Liest für die Umgebung, solange es niemand für ein Fenster tut (workflow-board/77): `read` beginnt und gibt zurück,
     * wie es endet. So melden nie zwei Leser nebeneinander, und kein älterer Stand kommt nach einem neueren. Auch mit
     * Fenster beginnt er gleich: Schließt es, bevor seine Seite dem Board folgt, läse sonst niemand.
     */
    unattended(environment: AbsolutePath, read: () => Disposable): Disposable {
      const reader: Unattended = { read, running: undefined }
      unattended.set(environment, reader)
      attend(environment)
      return {
        dispose() {
          reader.running?.dispose()
          if (unattended.get(environment) === reader) unattended.delete(environment)
        }
      }
    },
    /** Der Leser ohne Fenster hat einen neuen Stand. */
    observed(environment: AbsolutePath, snapshot: WorkflowSnapshot): void {
      if (!speakers.has(environment)) snapshots.emit(environment, snapshot)
    },
    /** Meldet jeden neuen Stand des Boards einer offenen Umgebung, mit Fenster oder ohne; mehrere Zuhörer zugleich. */
    onSnapshot: (listener: SnapshotListener): Disposable => snapshots.on(listener)
  }
}
