/**
 * Was mit ungespeicherten Dateien geschieht, bevor ein Weg sie schließt (dateien/98): still sichern, sonst fragen, dann
 * speichern oder verwerfen. Der Nutzer kann dabei weiterschreiben und Tabs nach vorn holen. Darum gilt immer der Wächter,
 * der die Datei jetzt hält, und am Ende steht ein letzter Blick auf den Text: Wer nach der Antwort weiterschrieb, behält
 * seinen Tab (Rahmen-Entscheidung 139). Jedes Warten hat eine Grenze (`leave-wait.ts`). Ohne Oberfläche.
 */
import type { PaneId, PaneScope } from '../../../shared/pane'
import type { GuardDecision } from '../frame/leaving'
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
  ask(open: readonly EditGuard[], needed: () => boolean, answered: (choice: UnsavedChoice) => void): Promise<unknown>
  /** Ruft `run`, sobald `isTrue` gilt, das an den Wächtern hängt; zurück kommt das Abmelden (`use-whenever.ts`). */
  whenever(isTrue: () => boolean, run: () => void): () => void
  /** Ob gerade eine Rückfrage zu sehen ist. */
  asking(): boolean
}

interface LeaveHow {
  /** Felder, für die die Ansicht aus dem Register antwortet. */
  except?: ReadonlySet<PaneId>
  /** Die Sicherungen fallen erst beim Schließen des Fensters weg. */
  window?: boolean
  onAsk?: () => void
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
  async function askAbout(files: readonly DirtyFile[], onAsk?: () => void) {
    const open = files.map(({ guard }) => guard)
    const decided = decisions.sinceNow()
    const needed = (): boolean => open.every(({ path }) => isOpen(path) && !decided.has(path))
    let answer: { choice: UnsavedChoice; files: ReturnType<typeof fileAnswer>[] } | undefined
    onAsk?.()
    await host.ask(open, needed, (choice) => {
      const clicked = files.map((file) => fileAnswer({ pane: file.pane, guard: holder(file) ?? file.guard }))
      answer = { choice, files: clicked }
      settle(
        clicked.map(({ guard }) => guard),
        choice
      )
    })
    if (answer) return answer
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

  /** Auch beim Nachsichern gelten die Frist, die Zahl der Versuche und „Verwerfen“ auf einem anderen Weg. */
  async function silent(file: DirtyFile, discarded: SinceNow, current?: () => boolean): Promise<boolean | 'late'> {
    for (let round = 0; round < SILENT_ROUNDS; round++) {
      const now = holder(file)
      if (!now || (current && (!current() || now !== file.guard))) return false
      if (!now.isDirty()) return true
      if (!automatic(now) || discarded.has(now.path)) return false
      const before = fileState(now)
      const checking = limited(now.autoSave())
      settling.set(now, checking)
      const saved = await checking
      if (settling.get(now) === checking) settling.delete(now)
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
        const answer = await askAbout([file], how.onAsk)
        if (answer === 'overtaken') return answer
        const clicked = answer.files[0]!
        if (!unchanged(clicked, holder(file) ?? file.guard)) return 'cancel'
        discarded.renew(file.guard.path)
        Object.assign(file.at, clicked.at)
        return answer.choice
      }
    }
  }

  /** Erst still sichern, sonst eine Frage für alle offenen Dateien. Noch keine Wirkung einer Nutzerwahl. */
  async function askLeave(panes: PaneScope, how: LeaveHow = {}): Promise<GuardDecision[] | undefined> {
    const discarded = discards.sinceNow()
    const dirty = () => dirtyIn(panes, how.except)
    const saved = new Set<string>()
    if ((await savesSettled(dirty())) && host.autoSave()) {
      for (const file of dirty()) {
        const result = await silent(file, discarded)
        if (result === 'late') break
        if (result) saved.add(file.guard.path)
      }
    }
    for (;;) {
      const open = dirty().filter(({ guard }) => !saved.has(guard.path) || !automatic(guard))
      if (!open.length) return []
      const answer = await askAbout(open, how.onAsk)
      if (answer === 'overtaken') continue
      const { choice, files } = answer
      if (choice === 'cancel' || files.some((file) => !unchanged(file, holder(file) ?? file.guard))) return undefined
      const path = actions(discards.sinceNow(), how)
      return Promise.all(files.map((file) => fileDecision(file, choice, path)))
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
        if (!current() || !isHeld(file)) return false
        const answer = await askAbout([file], how.onAsk)
        if (answer === 'overtaken') return isHeld(file) && !file.guard.isDirty()
        if (answer.choice === 'cancel') return false
        discarded.renew(file.guard.path)
        next = await fileDecision(answer.files[0]!, answer.choice, actions(discarded, how, current))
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
    onAsk?: () => void
  ): Promise<GuardDecision[] | undefined> {
    if (!current()) return undefined
    const how = onAsk ? { onAsk } : {}
    const discarded = discards.sinceNow()
    await savesSettled(dirtyIn(panes))
    while (current()) {
      const dirty = dirtyIn(panes)
      const quiet = dirty.filter(({ guard }) => automatic(guard) && !discarded.has(guard.path))
      const open = dirty.filter((file) => !quiet.includes(file))
      const answer = open.length ? await askAbout(open, onAsk) : undefined
      if (answer === 'overtaken') continue
      if (!current() || !open.every(isHeld)) return undefined
      const decisions = quiet.map((file) => automaticDecision(file, discarded, current, how))
      if (!answer) return decisions
      const { choice, files } = answer
      if (choice === 'cancel' || files.some((file) => !unchanged(file, file.guard))) return undefined
      const path = actions(discarded, how, current)
      for (const file of files) {
        discarded.renew(file.guard.path)
        decisions.push(await fileDecision(file, choice, path))
      }
      return decisions
    }
    return undefined
  }

  return { askLeave, prepare, unsaved }
}
