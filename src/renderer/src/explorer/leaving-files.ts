/**
 * Was mit ungespeicherten Dateien geschieht, bevor ein Weg sie schließt (dateien/98): still sichern, sonst fragen, dann
 * speichern oder verwerfen. Der Nutzer kann dabei weiterschreiben und Tabs nach vorn holen. Darum gilt immer der Wächter,
 * der die Datei jetzt hält, und am Ende steht ein letzter Blick auf den Text: Wer nach der Antwort weiterschrieb, behält
 * seinen Tab (Rahmen-Entscheidung 139). Jedes Warten hat eine Grenze (`leave-wait.ts`). Ohne Oberfläche.
 */
import type { PaneId, PaneScope } from '../../../shared/pane'
import type { GuardDecision } from '../frame/leaving'
import type { CheckFiles } from '../frame/leaving-plan'
import type { EditGuard } from './edit-guard'
import type { UnsavedState } from '../frame/leave-answers'
import { fileAnswer, fileDecision, fileState, unchanged } from './file-answers'
import { withinLeave } from './leave-wait'

/** Die Antwort auf „Speichern, Verwerfen, Abbrechen“. */
export type UnsavedChoice = 'save' | 'discard' | 'cancel'

/** Eine Datei mit Ungespeichertem und das Feld, unter dem ihr Wächter steht. */
export interface DirtyFile {
  pane: PaneId
  guard: EditGuard
}

interface LeavingFilesHost {
  guards: ReadonlyMap<PaneId, EditGuard>
  dirtyIn(panes: PaneScope, except?: ReadonlySet<PaneId>): DirtyFile[]
  /** Ob der Wächter zu einem schon geschlossenen Tab gehört und nur noch nicht weggeräumt ist. */
  stale(guard: EditGuard): boolean
  /** Im selben Feld meldete sich eine andere Datei an, bevor die bisherige sich abmeldete. */
  replaced(guard: EditGuard): boolean
  /** „Automatisch speichern“. */
  autoSave(): boolean
  /**
   * Eine Rückfrage für alle diese Dateien. `needed` fragt, sobald sie an der Reihe ist; gilt sie nicht mehr, kommt sie
   * nicht. `answered` läuft nur mit einer Antwort des Nutzers, noch vor der nächsten Rückfrage.
   */
  ask(
    open: readonly EditGuard[],
    needed: () => boolean,
    answered: (choice: UnsavedChoice) => void,
    signal?: AbortSignal
  ): Promise<unknown>
  /** Ruft `run`, sobald `isTrue` gilt, das an den Wächtern hängt; zurück kommt das Abmelden (`use-whenever.ts`). */
  whenever(isTrue: () => boolean, run: () => void): () => void
  /** Ob gerade eine Rückfrage zu sehen ist. */
  asking(): boolean
}

interface LeaveHow {
  signal?: AbortSignal | undefined
  /** Felder, für die die Ansicht aus dem Register antwortet. */
  except?: ReadonlySet<PaneId>
  /** Die Sicherungen fallen erst beim Schließen des Fensters weg. */
  window?: boolean
  onAsk?: () => void
  checkFiles?: CheckFiles | undefined
}

/** So oft sichert das Verlassen still nach, wenn währenddessen neuer Text kommt. Danach fragt es. */
const SILENT_ROUNDS = 3

/** Zählt je Datei mit; `sinceNow` sagt ab jetzt, ob etwas dazukam. */
function pathCounter() {
  const counts = new Map<string, number>()
  const of = (path: string): number => counts.get(path) ?? 0
  return {
    add: (path: string): void => void counts.set(path, of(path) + 1),
    sinceNow() {
      const known = new Map(counts)
      return {
        has: (path: string): boolean => of(path) !== (known.get(path) ?? 0),
        /** Eine neuere Antwort zur Datei gilt. */
        renew: (path: string): void => void known.set(path, of(path))
      }
    }
  }
}
type SinceNow = ReturnType<ReturnType<typeof pathCounter>['sinceNow']>

/** Die Antwort und die Fassungen der genannten Dateien, gemeinsam beim Klick festgehalten. */
interface Reply {
  choice: UnsavedChoice
  files: ReturnType<typeof fileAnswer>[]
  discarded: SinceNow
}

export function createLeavingFiles(host: LeavingFilesHost) {
  const { guards, dirtyIn } = host
  const limited = <T>(work: Promise<T>): Promise<T | 'late'> => withinLeave(work, host.asking)
  /** Wer die Datei jetzt hält: Kam ihr Tab nach vorn, ist es ein anderer als vorher. */
  const holderOf = (path: string): EditGuard | undefined =>
    [...guards.values()].find((guard) => guard.path === path && !host.stale(guard))
  /** Bei zwei Feldern für denselben Pfad zählt jeder Entwurf. */
  const holder = ({ pane, guard }: DirtyFile): EditGuard | undefined =>
    guards.get(pane) === guard && !host.stale(guard) ? guard : holderOf(guard.path)
  /** Wie oft „Verwerfen“ je Datei schon galt. Ein anderer Weg, der sie noch auf seiner Liste hat, schreibt sie nicht mehr. */
  const discards = pathCounter()
  /** Wie oft „Speichern“ oder „Verwerfen“ je Datei schon galt. Fragt ein zweiter Weg nach ihr, wartet er deren Wirkung ab. */
  const decisions = pathCounter()
  /** Wie `dirtyIn`, sonst sähe ein überholter Weg dieselbe Datei immer wieder als offen und als erledigt. */
  const isOpen = (path: string): boolean =>
    [...guards.values()].some((guard) => guard.path === path && !host.stale(guard) && guard.isDirty())

  /** Hält die Antwort fest. Nach „Abbrechen“ und „Verwerfen“ schreibt und fragt kein angestellter Auftrag der Dateien mehr. */
  function settle(open: readonly EditGuard[], choice: UnsavedChoice): void {
    for (const guard of open) {
      if (choice !== 'cancel') decisions.add(guard.path)
      if (choice === 'save') continue
      if (choice === 'discard') discards.add(guard.path)
      guard.withdraw?.(choice === 'discard' ? 'all' : 'leave')
    }
  }

  /**
   * Fragt. `'overtaken'`: Bis die Frage an die Reihe kam, galt für eine der Dateien schon die Antwort an einen anderen
   * Weg, oder sie ist nicht mehr offen. Dann kam sie nicht, und der Weg sieht neu nach, was noch offen ist. Er wartet
   * dafür höchstens so lange wie auf ein Schreiben, bis jene Antwort gewirkt hat.
   */
  async function askAbout(files: readonly DirtyFile[], { onAsk, checkFiles, signal }: LeaveHow) {
    const open = files.map(({ guard }) => guard)
    const paths = open.map(({ path }) => path)
    const cancel = (): Reply => ({ choice: 'cancel', files: [], discarded: discards.sinceNow() })
    const stillLeaves = (): boolean => !signal?.aborted && checkFiles?.(paths) !== false
    if (!stillLeaves()) return cancel()
    const decided = decisions.sinceNow()
    const needed = (): boolean => stillLeaves() && paths.every((path) => isOpen(path) && !decided.has(path))
    let answer: Reply | undefined
    onAsk?.()
    await host.ask(
      open,
      needed,
      (choice) => {
        // Noch vor dem Widerruf laufender Aufträge prüfen, dass die Antwort keinen neuen Halter trifft.
        if (!stillLeaves()) {
          answer = cancel()
          return
        }
        const clicked = files.map((file) => fileAnswer({ pane: file.pane, guard: holder(file) ?? file.guard }))
        settle(
          clicked.map(({ guard }) => guard),
          choice
        )
        answer = { choice, files: clicked, discarded: discards.sinceNow() }
      },
      signal
    )
    if (answer) return answer
    if (!stillLeaves()) return cancel()
    const waiting = open.filter(({ path }) => decided.has(path))
    let stop: (() => void) | undefined
    const isClear = (): boolean => !waiting.some(({ path }) => isOpen(path))
    await limited(new Promise<void>((resolve) => (stop = host.whenever(isClear, resolve))))
    stop?.()
    return 'overtaken' as const
  }

  // Das Modell meldet das Ende des Schreibens schon vor der Bestätigung des Wächters. Ein zweiter Weg
  // (etwa Zurück neben „Tab schließen“) muss beides abwarten, damit er den ersten nicht überholt.
  const settling = new WeakMap<EditGuard, Promise<boolean | 'late'>>()

  function matchingSave({ guard }: DirtyFile): Promise<unknown>[] {
    const held = guard.snapshot()
    if (!held?.pending || held.pending.text !== held.draft) return []
    const checking = settling.get(guard)
    return checking ? [held.pending.done, checking] : [held.pending.done]
  }

  /** Schreibt gerade jemand genau den offenen Text, etwa nach Cmd+S, wartet der Weg darauf. */
  async function savesSettled(files: readonly DirtyFile[]): Promise<boolean> {
    const running = files.flatMap(matchingSave)
    return !running.length || (await limited(Promise.all(running))) !== 'late'
  }

  const automatic = (guard: EditGuard): boolean => host.autoSave() && guard.canAutoSave()

  /** Ohne den Wächter, den die Frage sah, wechselt der Workspace nicht. */
  const isHeld = ({ pane, guard }: DirtyFile): boolean => guards.get(pane) === guard && !host.stale(guard)

  /** Beim Schließen kann ein anderer Tab die Datei übernehmen, beim Workspace-Wechsel gilt der frühere Plan. */
  function maySave(file: DirtyFile, current?: () => boolean): EditGuard | undefined {
    if (!current) return holder(file)
    return current() && isHeld(file) ? file.guard : undefined
  }

  /** Andere Wege warten auf die Bestätigung desselben Wächters, auch beim Abbruch durch die Frist. */
  async function saveHeld(guard: EditGuard): Promise<boolean | 'late'> {
    const checking = limited(guard.autoSave())
    settling.set(guard, checking)
    try {
      return await checking
    } finally {
      if (settling.get(guard) === checking) settling.delete(guard)
    }
  }

  /** Auch beim Nachsichern gelten die Frist, die Zahl der Versuche und „Verwerfen“ auf einem anderen Weg. */
  async function silent(file: DirtyFile, discarded: SinceNow, current?: () => boolean): Promise<boolean | 'late'> {
    for (let round = 0; round < SILENT_ROUNDS; round++) {
      const now = maySave(file, current)
      if (!now) return false
      if (!now.isDirty()) return true
      if (!automatic(now) || discarded.has(now.path)) return false
      const before = fileState(now)
      const saved = await saveHeld(now)
      if (saved === 'late') return saved
      const after = holder(file)
      if (!after || !after.isDirty()) return true
      if (fileState(after).state === before.state) return false
    }
    return false
  }

  /** Der Rahmen kann vor der Wirkung noch eine spätere Eingabe still sichern (`saveLate`). */
  function unsaved(file: DirtyFile): UnsavedState[number] {
    const { guard } = file
    const at = fileState(guard)
    if (!automatic(guard)) return [guard.path, at]
    const discarded = discards.sinceNow()
    const save = async (): Promise<boolean> => {
      const now = holder(file)
      if (!now || !unchanged({ at }, now)) return false
      const saved = await silent(file, discarded)
      if (saved === 'late') holder(file)?.withdraw?.('leave')
      return saved === true
    }
    return [guard.path, { ...at, save }]
  }

  /** Nur die tatsächlich gefragten Dateien erhalten eine Antwort, keine während der Frage dazugekommene. */
  function actions(discarded: SinceNow, how: LeaveHow, current?: () => boolean) {
    return {
      ...how,
      holder(file: DirtyFile) {
        const previous = how.window && host.replaced(file.guard) && !host.stale(file.guard)
        return holder(file) ?? (previous ? file.guard : undefined)
      },
      limited,
      ...(current && { current }),
      discarded: discarded.has,
      async again(file: ReturnType<typeof fileAnswer>): Promise<UnsavedChoice | 'overtaken'> {
        const answer = await askAbout([file], how)
        if (answer === 'overtaken') return answer
        if (answer.choice === 'cancel') return 'cancel'
        const clicked = answer.files[0]!
        if (!unchanged(clicked, holder(file) ?? file.guard)) return 'cancel'
        discarded.renew(file.guard.path)
        Object.assign(file.at, clicked.at)
        return answer.choice
      }
    }
  }

  /** Das automatische Sichern endet spätestens nach drei Runden je Datei. Danach fragt der Weg. */
  async function saveOpen(files: readonly DirtyFile[], discarded: SinceNow) {
    const saved = new Set<string>()
    for (const file of files) {
      const result = await silent(file, discarded)
      if (result === 'late') break
      if (result) saved.add(file.guard.path)
    }
    return saved
  }

  /** Gilt eine Antwort schon beim Zurückkehren aus dem Dialog nicht mehr, wirkt keine davon. */
  function decide({ choice, files, discarded }: Reply, how: LeaveHow, current?: () => boolean) {
    if (choice === 'cancel' || files.some((file) => !unchanged(file, holder(file) ?? file.guard))) return undefined
    const path = actions(discarded, how, current)
    return Promise.all(files.map((file) => fileDecision(file, choice, path)))
  }

  /** Erst still sichern, sonst eine Frage für alle offenen Dateien. Noch keine Wirkung einer Nutzerwahl. */
  async function askLeave(panes: PaneScope, how: LeaveHow = {}): Promise<GuardDecision[] | undefined> {
    const discarded = discards.sinceNow()
    const dirty = () => dirtyIn(panes, how.except)
    const ready = (await savesSettled(dirty())) && host.autoSave()
    const saved = ready ? await saveOpen(dirty(), discarded) : new Set<string>()
    for (;;) {
      const open = dirty().filter(({ guard }) => !saved.has(guard.path) || !automatic(guard))
      if (!open.length) return []
      const answer = await askAbout(open, how)
      if (answer === 'overtaken') continue
      return decide(answer, how)
    }
  }

  /** Beim Wechsel bleiben die automatischen Versuche bis nach den übrigen Fragen zurückgestellt. */
  function automaticDecision(
    file: DirtyFile,
    discarded: SinceNow,
    current: () => boolean,
    how: LeaveHow
  ): GuardDecision {
    let next: GuardDecision | undefined
    return {
      async save() {
        const saved = await silent(file, discarded, current)
        if (saved !== 'late') return saved
        if (!maySave(file, current)) return false
        const answer = await askAbout([file], how)
        if (answer === 'overtaken') return isHeld(file) && !file.guard.isDirty()
        if (!maySave(file, current)) return false
        next = (await decide(answer, how, current))?.[0]
        if (!next) return false
        return next.save ? next.save() : true
      },
      get of() {
        return next?.of ?? []
      },
      finish: () => next?.finish?.(),
      holds: () => isHeld(file) && (next?.holds?.() ?? true)
    }
  }

  /** Beim Wechsel des Workspace gelten Antworten nur im selben Feld und beim selben Wächter. */
  async function prepare(
    panes: readonly PaneId[],
    current: () => boolean,
    onAsk?: () => void,
    checkFiles?: CheckFiles,
    signal?: AbortSignal
  ): Promise<GuardDecision[] | undefined> {
    if (!current()) return undefined
    const how = { ...(onAsk && { onAsk }), checkFiles, signal }
    const discarded = discards.sinceNow()
    await savesSettled(dirtyIn(panes))
    while (current()) {
      const dirty = dirtyIn(panes)
      const quiet = dirty.filter(({ guard }) => automatic(guard) && !discarded.has(guard.path))
      const open = dirty.filter((file) => !quiet.includes(file))
      const answer = open.length ? await askAbout(open, how) : undefined
      if (answer === 'overtaken') continue
      if (!current() || !open.every(isHeld)) return undefined
      const decisions = quiet.map((file) => automaticDecision(file, discarded, current, how))
      if (!answer) return decisions
      const chosen = await decide(answer, how, current)
      return chosen && [...decisions, ...chosen]
    }
    return undefined
  }

  return { askLeave, prepare, unsaved }
}
