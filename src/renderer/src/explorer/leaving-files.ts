/**
 * Was mit ungespeicherten Dateien geschieht, bevor ein Weg sie schließt (dateien/98): still sichern, sonst fragen, dann
 * speichern oder verwerfen. Der Nutzer kann dabei weiterschreiben und Tabs nach vorn holen. Darum gilt immer der Wächter,
 * der die Datei jetzt hält, und am Ende steht ein letzter Blick auf den Text: Wer nach der Antwort weiterschrieb, behält
 * seinen Tab (Rahmen-Entscheidung 139). Jedes Warten hat eine Grenze (`leave-wait.ts`). Ohne Oberfläche.
 */
import type { PaneId, PaneScope } from '../../../shared/pane'
import type { EditGuard, LeaveDecision } from './edit-guard'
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
  dirtyIn(panes: PaneScope): DirtyFile[]
  /** Ob der Wächter zu einem schon geschlossenen Tab gehört und nur noch nicht weggeräumt ist. */
  stale(guard: EditGuard): boolean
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

/** Wie der Weg das Verwerfen festhält und was er vor der Rückfrage tut. */
interface LeaveHow {
  /** Merkt das Verworfene vor; ohne Angabe räumt die Datei ihre Sicherung gleich weg. */
  remember?: (guard: EditGuard) => Promise<void>
  /** Läuft, bevor eine Rückfrage kommt. */
  beforeAsk?: () => void
  /** Ginge der Weg jetzt noch? Gefragt, bevor eine Datei ihre Sicherung verliert. */
  goes?: () => boolean
  /** Startet beim letzten Blick auf die Eingaben die Beobachtung für den Widerruf im Fenster. */
  approved?: () => void
}

/** So oft sichert das Verlassen still nach, wenn währenddessen neuer Text kommt. Danach fragt es. */
const SILENT_ROUNDS = 3

/** Nach „Verwerfen“ zählt die Eingabe selbst. Wer dasselbe neu tippt, widerruft auch damit seine Antwort. */
type Input = string | symbol | undefined
type AnsweredInputs = ReadonlyMap<string, Input>

interface Answer {
  choice: UnsavedChoice
  inputs: AnsweredInputs
}

/** „Speichern“ gilt dem Wortlaut. Beim erneuten Einhängen einer gesicherten Datei entfällt die Kennung von „Verwerfen“. */
const textOf = (guard: EditGuard | undefined): string | undefined => guard?.snapshot()?.draft

function inputOf(guard: EditGuard | undefined): Input {
  const held = guard?.snapshot()
  return held?.discardedInput ?? held?.draft
}

/** Bis zum nächsten Schritt der aufrufenden Funktion kann der Nutzer schon wieder geschrieben haben. */
function approve(how: LeaveHow): true {
  how.approved?.()
  return true
}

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

/** Das laufende Schreiben, wenn es genau den Text im Editor sichert. */
function matchingSave({ guard }: DirtyFile): Promise<unknown>[] {
  const held = guard.snapshot()
  return held?.pending && held.pending.text === held.draft ? [held.pending.done] : []
}

export function createLeavingFiles(host: LeavingFilesHost) {
  const { guards, dirtyIn } = host
  const limited = <T>(work: Promise<T>): Promise<T | 'late'> => withinLeave(work, host.asking)
  /** Wer die Datei jetzt hält: Kam ihr Tab nach vorn, ist es ein anderer als vorher. */
  const holderOf = (path: string): EditGuard | undefined =>
    [...guards.values()].find((guard) => guard.path === path && !host.stale(guard))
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
      ;(holderOf(guard.path) ?? guard).withdraw?.(choice === 'discard' ? 'all' : 'leave')
    }
  }

  /**
   * Fragt. `'overtaken'`: Bis die Frage an die Reihe kam, galt für eine der Dateien schon die Antwort an einen anderen
   * Weg, oder sie ist nicht mehr offen. Dann kam sie nicht, und der Weg sieht neu nach, was noch offen ist. Er wartet
   * dafür höchstens so lange wie auf ein Schreiben, bis jene Antwort gewirkt hat.
   */
  async function askAbout(open: readonly EditGuard[], panes: PaneScope): Promise<Answer | 'overtaken'> {
    const decided = decisions.sinceNow()
    const needed = (): boolean => open.every(({ path }) => isOpen(path) && !decided.has(path))
    let answer: Answer | undefined
    await host.ask(open, needed, (choice) => {
      settle(open, choice)
      // Noch im Klick festhalten, bevor eine weitere Eingabe die Antwort aufhebt.
      answer = { choice, inputs: answeredInputs(open, panes, choice === 'save' ? textOf : inputOf) }
    })
    if (answer) return answer
    const waiting = open.filter(({ path }) => decided.has(path))
    let stop: (() => void) | undefined
    const isClear = (): boolean => !waiting.some(({ path }) => isOpen(path))
    await limited(new Promise<void>((resolve) => (stop = host.whenever(isClear, resolve))))
    stop?.()
    return 'overtaken'
  }

  /** Schreibt gerade jemand genau den offenen Text, etwa nach Cmd+S, wartet der Weg darauf. `false`: Es dauert zu lange. */
  async function savesSettled(panes: PaneScope): Promise<boolean> {
    const running = dirtyIn(panes).flatMap(matchingSave)
    return !running.length || (await limited(Promise.all(running))) !== 'late'
  }

  /** Sichert still, auch was währenddessen dazukommt. Was danach offen ist, braucht eine Antwort. */
  async function saveSilently(panes: PaneScope, discarded: SinceNow): Promise<void> {
    for (let round = 0; round < SILENT_ROUNDS; round++) {
      const ready = dirtyIn(panes).filter(({ guard }) => guard.canAutoSave() && !discarded.has(guard.path))
      if (!ready.length) return
      for (const { guard } of ready) {
        const holder = holderOf(guard.path)
        if (!holder?.isDirty() || !holder.canAutoSave() || discarded.has(guard.path)) continue
        if ((await limited(holder.autoSave())) === 'late') return
      }
    }
  }

  /** Je Datei die Eingabe, für die eine Antwort gilt: die genannten und was bis zur Antwort noch dazukam. */
  function answeredInputs(named: readonly EditGuard[], panes: PaneScope, read: typeof inputOf): Map<string, Input> {
    const paths = [...named, ...dirtyIn(panes).map(({ guard }) => guard)].map(({ path }) => path)
    return new Map(paths.map((path) => [path, read(holderOf(path))]))
  }

  /** Seit der Antwort kam kein neuer Text dazu, auch kein inzwischen gesicherter. */
  function untouched(answered: AnsweredInputs, read: typeof inputOf): boolean {
    return [...answered].every(([path, input]) => {
      const now = read(holderOf(path))
      return now === undefined || now === input
    })
  }

  /** Speichert eine Datei nach der anderen, neueren und inzwischen verworfenen Text nicht. `false`: Eine scheiterte. */
  async function saveAnswered(answered: AnsweredInputs): Promise<boolean | 'late'> {
    const discarded = discards.sinceNow()
    for (const [path, input] of answered) {
      const holder = holderOf(path)
      if (!holder?.isDirty() || discarded.has(path) || textOf(holder) !== input) continue
      const saved = await limited(holder.save())
      if (saved === 'late') return 'late'
      if (!saved && textOf(holderOf(path)) === input) return false
    }
    return true
  }

  /** Führt „Speichern“ aus. `true`: Alles steht in der Datei, und seit der Antwort kam nichts dazu. */
  async function finishSaving(answered: AnsweredInputs, panes: PaneScope, how: LeaveHow): Promise<boolean | 'late'> {
    const saved = await saveAnswered(answered)
    if (!saved || !untouched(answered, textOf)) return false
    // Kam eine Datei beim Schreiben nach vorn, erfährt ihr neues Feld die Antwort erst jetzt.
    if (saved === 'late' || !(await savesSettled(panes))) return 'late'
    return !dirtyIn(panes).length && untouched(answered, textOf) && approve(how)
  }

  /**
   * Verwirft die genannten Dateien; `false`: Eine andere bekam inzwischen Text, er schrieb weiter, oder der Weg ginge
   * nicht mehr. Dann bleibt auch die lokale Sicherung: Sie geht erst, wenn nichts mehr dazwischenkommt.
   */
  async function discard(
    named: readonly EditGuard[],
    panes: PaneScope,
    answered: AnsweredInputs,
    how: LeaveHow
  ): Promise<boolean> {
    const { remember, goes } = how
    const paths = new Set(named.map(({ path }) => path))
    const open = (): EditGuard[] =>
      [...paths].flatMap((path) => holderOf(path) ?? []).filter((guard) => guard.isDirty())
    if (remember) for (const holder of open()) await limited(remember(holder))
    const isCovered = dirtyIn(panes).every(({ guard }) => paths.has(guard.path)) && untouched(answered, inputOf)
    if (!isCovered || goes?.() === false) return false
    if (!remember) for (const holder of open()) holder.discardDraft?.()
    return approve(how)
  }

  /**
   * Prüft vor einem Weg, der die Dateien der Felder verlässt, ob das geht. Ist „Automatisch speichern“ an, sichert er
   * still. Gelingt das nicht, oder ist es aus, fragt er einmal für alle übrigen Dateien; bleibt die Platte nach
   * „Speichern“ stumm, noch einmal. Mit „Abbrechen“ bleibt alles, wie es war. `true`: In diesen Feldern ginge nichts
   * verloren.
   */
  async function confirm(panes: PaneScope, how: LeaveHow = {}): Promise<boolean> {
    const discarded = discards.sinceNow()
    if ((await savesSettled(panes)) && host.autoSave()) await saveSilently(panes, discarded)
    for (;;) {
      const named = dirtyIn(panes).map(({ guard }) => guard)
      if (!named.length) return approve(how)
      how.beforeAsk?.()
      const answer = await askAbout(named, panes)
      if (answer === 'overtaken') continue
      if (answer.choice === 'cancel') return false
      if (answer.choice === 'discard') return discard(named, panes, answer.inputs, how)
      const allowed = await finishSaving(answer.inputs, panes, how)
      if (allowed !== 'late') return allowed
    }
  }

  /** Ob unter dem Feld noch derselbe Wächter steht. */
  const isHeld = ({ pane, guard }: DirtyFile): boolean => guards.get(pane) === guard

  /** Die Antworten eines Wechsels, dessen Wirkung noch wartet (`prepare`). */
  function pendingAnswers(panes: readonly PaneId[]) {
    /** Die Eingabe, für die eine Antwort gilt, und welche Dateien sie verwirft. */
    const answered = new Map<EditGuard, Input>()
    const dropped = new Set<EditGuard>()
    const discarded = discards.sinceNow()

    async function ask(files: readonly DirtyFile[]): Promise<UnsavedChoice | 'overtaken'> {
      const answer = await askAbout(
        files.map(({ guard }) => guard),
        panes
      )
      if (answer === 'overtaken') return answer
      const { choice, inputs } = answer
      for (const { guard } of files) {
        answered.set(guard, inputs.get(guard.path))
        discarded.renew(guard.path)
        if (choice === 'discard') dropped.add(guard)
      }
      return choice
    }

    /** Ob der Wächter jetzt schreiben darf: Er hält die Datei noch, und nach der Antwort kam weder Text noch „Verwerfen“. */
    function maySave(file: DirtyFile): boolean {
      const { guard } = file
      if (!isHeld(file) || discarded.has(guard.path)) return false
      return answered.has(guard) ? textOf(guard) === answered.get(guard) : guard.canAutoSave()
    }

    /** Bleibt die Platte stumm, entscheidet der Nutzer, statt dass der Wechsel hängt. */
    async function saveOrAsk(file: DirtyFile): Promise<boolean> {
      const saved = await limited(file.guard.autoSave())
      if (saved !== 'late') return saved
      if (!maySave(file)) return false
      const choice = await ask([file])
      if (choice === 'cancel') return false
      // Ein anderer Weg hat sie inzwischen gesichert.
      if (choice === 'overtaken' && isHeld(file) && !file.guard.isDirty()) return true
      return dropped.has(file.guard) || (maySave(file) && saveOrAsk(file))
    }

    /** Ohne Antwort dazu sichert die Automatik auch nach, was währenddessen dazukommt. */
    async function save(file: DirtyFile): Promise<boolean> {
      for (let round = 0; round < SILENT_ROUNDS && maySave(file); round++) {
        if (await saveOrAsk(file)) return true
        if (answered.has(file.guard)) return false
      }
      return false
    }

    function decide(file: DirtyFile): LeaveDecision {
      const { guard } = file
      const finish = (): void => {
        if (dropped.has(guard)) guard.discardDraft?.()
      }
      return dropped.has(guard) ? { finish } : { save: () => save(file), finish }
    }

    /** Der letzte Blick vor dem Wechsel: nichts Ungespeichertes außer dem Verworfenen, und nichts Neueres. */
    const holds = (): boolean =>
      dirtyIn(panes).every(({ guard }) => dropped.has(guard)) &&
      [...answered].every(([guard, input]) => {
        const now = dropped.has(guard) ? inputOf(guard) : textOf(guard)
        return now === undefined || now === input
      })

    return { ask, decide, holds }
  }

  /**
   * Sammelt die Antworten, ohne sie auszuführen (`LeaveDecision`), etwa beim Wechsel des Workspace: eine Rückfrage für
   * alle Dateien, die nicht von selbst speichern. Ein Schreibkonflikt bleibt im Editor lösbar.
   */
  async function prepare(panes: readonly PaneId[], current: () => boolean): Promise<LeaveDecision[] | undefined> {
    if (!current()) return undefined
    const answers = pendingAnswers(panes)
    await savesSettled(panes)
    while (current()) {
      const dirty = dirtyIn(panes)
      const automatic = dirty.filter(({ guard }) => host.autoSave() && guard.canAutoSave())
      const open = dirty.filter((file) => !automatic.includes(file))
      const choice = open.length ? await answers.ask(open) : undefined
      if (choice === 'overtaken') continue
      if (choice === 'cancel' || !current() || !open.every(isHeld)) return undefined
      return [...[...automatic, ...open].map(answers.decide), { holds: answers.holds }]
    }
    return undefined
  }

  /**
   * Die beim Zustimmen noch offenen Eingaben. Der synchrone Beobachter sieht beim Laden eines neuen Feldes
   * zuerst den Grundstand und erst dann den Text. Dieser Zwischenstand widerruft keine Zustimmung.
   */
  function openInputs(): Map<string, Input> {
    const inputs = new Map<string, Input>()
    for (const guard of guards.values()) {
      if (guard.isDirty() && guard.hasInput?.() !== false) inputs.set(guard.path, inputOf(guard))
    }
    return inputs
  }

  return { confirm, prepare, openInputs }
}
