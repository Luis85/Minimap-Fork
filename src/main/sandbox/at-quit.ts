/**
 * Die Sandboxes beim Beenden der App (ADR 0048, sandbox-projekt/09): nachsehen, welche in die Rückfrage gehören, die
 * Antwort merken, behaltene vor den Schritten des Beendens verschieben und den Rest in seinem Schritt löschen. Was der
 * Nutzer in der Rückfrage nicht gesehen und mit „Löschen“ beantwortet hat, geht nur unverändert und ohne Arbeit darin.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { PathPlatform } from '../../shared/path-containment'
import type { KeepRefusal } from '../../shared/sandbox/keeping'
import { sandboxName } from '../../shared/sandbox/name'
import type { QuitSandbox, QuitSandboxAnswer } from '../../shared/sandbox/quitting'
import type { WindowConnection } from '../ports/connection'
import type { QuitEffects } from '../ports/quit-effects'
import type { SandboxChangesOf } from './changes'
import type { createSandboxDeletion } from './delete'
import { insideByPath } from './inside'
import type { createSandboxKeeping } from './keep'
import type { createSandboxListing } from './listing'
import { untilAborted } from '../../shared/util/until-aborted'
import type { SandboxWorkOf } from './work'
import type { Inside } from './workers'

interface AtQuitParts {
  all: ReturnType<typeof createSandboxListing>
  changesOf: SandboxChangesOf
  workOf: SandboxWorkOf
  /** `noteForeignWriter` vermerkt an einer, dass Fremdes ihr Löschen aufhielt. */
  deletion: Pick<ReturnType<typeof createSandboxDeletion>, 'remove' | 'removeUnchanged' | 'noteForeignWriter'>
  /** Schließt freie Chats darin; sie hielten ein Löschen ohne Rückfrage sonst auf. */
  closeIdle(path: AbsolutePath): Promise<void>
  keeping: Pick<ReturnType<typeof createSandboxKeeping>, 'choosePlace' | 'move'>
  /** Was zu ihr gehört, auch ein Worktree, der anderswo liegt. */
  insideOf(path: AbsolutePath): Promise<Inside>
  platform: PathPlatform
  /** Ohne Warten: ob diese Instanz Sandboxes löschen darf und es welche geben kann. Sonst hält nichts das Beenden an. */
  present(): boolean
  /** Verwaist aus einem früheren Lauf und in diesem nicht geöffnet: Sie wartet auf der Startseite, nicht in der Rückfrage. */
  isOrphan(path: AbsolutePath): boolean
  /** Die App startet gleich neu (Erweiterungen); für den Nutzer ist das kein Beenden. */
  restarting(): boolean
  /** Schließt die Fenster darin, ohne noch einmal zu fragen. `false`: Eines blieb offen. */
  closeWindows(inside: Inside, transition: symbol): Promise<boolean>
  refused(name: string, reason: KeepRefusal): Promise<void>
  /** Die Namen derer, die noch umziehen; leer: keine mehr. */
  showMoving(names: string[]): void
  /** Sie ist umgezogen: Die Liste „Zuletzt geöffnet“ ist neu, und verwaist ist sie nicht mehr. */
  moved(path: AbsolutePath): void
  limits: { lookMs: number; removeMs: number }
}

interface Entry {
  path: AbsolutePath
  inside: Inside
  row: QuitSandbox
}

export function createSandboxesAtQuit(parts: AtQuitParts) {
  const { all, platform, keeping, limits } = parts
  /** Die Zeilen der letzten Rückfrage. */
  let asked: Entry[] = []
  /** Die Liste kam nicht rechtzeitig: Was darin geschah, weiß niemand; ohne Zusage geht dann nichts. */
  let unlisted = false
  let kept: { entry: Entry; place: AbsolutePath }[] = []
  /** Mit „Löschen“ beantwortet; gilt erst, wenn das Beenden beschlossen ist (`confirm`). */
  let answered: AbsolutePath[] = []
  let agreed: ReadonlySet<AbsolutePath> = new Set()
  let ending = new AbortController()
  /** „Abbrechen“ während des Verschiebens; für jedes Verschieben eine neue. */
  let stopping = new AbortController()
  let moving: Promise<unknown> = Promise.resolve()

  function withdraw(): void {
    // Nach abgebrochenem Kernende beginnt eine neue Runde. Alte Dialoge behalten ihr abgebrochenes Signal.
    ending.abort()
    ending = new AbortController()
    asked = []
    unlisted = false
    kept = []
    answered = []
    agreed = new Set()
  }

  async function entryOf(
    { path, marker }: Awaited<ReturnType<typeof all>>[number],
    signal: AbortSignal
  ): Promise<Entry | undefined> {
    const [changes, work, inside] = await Promise.all([
      untilAborted(parts.changesOf(path), signal, { reason: 'unknown' as const }),
      parts.workOf(path, signal),
      untilAborted(parts.insideOf(path), signal, insideByPath(path, platform))
    ])
    const known = 'reason' in changes ? undefined : changes
    const running = typeof work === 'string' ? { sessions: 0, terminals: 0 } : work
    if (known?.total === 0 && typeof work !== 'string' && !running.sessions && !running.terminals) return undefined
    const row = {
      id: marker.id,
      name: sandboxName(marker.createdAt),
      changes: known ? known.total - known.worktrees : null,
      worktrees: known?.worktrees ?? 0,
      ...running,
      stays: work === 'foreign'
    }
    return { path, inside, row }
  }

  /** Ob es beim Beenden um Sandboxes gehen kann; ohne Warten. */
  const isActive = (): boolean => parts.present() && !parts.restarting()

  async function look(isCurrent: () => boolean = () => true) {
    if (isCurrent()) withdraw()
    const { signal: round } = ending
    const current = () => !round.aborted && isCurrent()
    // Die übrigen Sessions können erst nach der nächsten Rückfrage eintreffen.
    function currentRows<T extends { cwd: string }>(running: readonly T[]) {
      return current() ? rowsFor(running) : { rows: [], outside: [...running] }
    }
    if (!current() || !isActive()) return currentRows
    const signal = AbortSignal.timeout(limits.lookMs)
    const listed = await untilAborted(all(), signal, undefined)
    if (!current()) return currentRows
    const entries = await Promise.all(
      (listed ?? []).filter(({ path }) => !parts.isOrphan(path)).map((one) => entryOf(one, signal))
    )
    if (current()) {
      unlisted = listed === undefined
      asked = entries.filter((entry) => entry !== undefined)
    }
    return currentRows
  }

  /** Die Zeilen, und die Sessions, über die keine entscheidet. Eine Session in einer Zeile zählt dort mit. */
  function rowsFor<T extends { cwd: string }>(running: readonly T[]): { rows: QuitSandbox[]; outside: T[] } {
    let outside = [...running]
    asked = asked.map((entry) => {
      if (entry.row.stays) return entry
      const here = outside.filter(({ cwd }) => entry.inside(cwd)).length
      outside = outside.filter(({ cwd }) => !entry.inside(cwd))
      return { ...entry, row: { ...entry.row, sessions: Math.max(entry.row.sessions, here) } }
    })
    return { rows: asked.map(({ row }) => row), outside }
  }

  async function chooseFor(entry: Entry, page: WindowConnection | null, current: () => boolean): Promise<boolean> {
    const chosen = await keeping.choosePlace(entry.path, page, current)
    if (!current()) return false
    if ('place' in chosen) {
      kept.push({ entry, place: chosen.place })
      return true
    }
    if ('reason' in chosen && chosen.reason !== 'aborted') await parts.refused(entry.row.name, chosen.reason)
    return false
  }

  async function choosePlaces(
    answers: readonly QuitSandboxAnswer[] | undefined,
    page: WindowConnection | null,
    valid: () => boolean = () => true
  ): Promise<boolean> {
    const { signal } = ending
    const current = () => !signal.aborted && valid()
    if (!current()) return false
    answered = []
    kept = []
    for (const entry of asked) {
      const given = answers?.filter(({ id }) => id === entry.row.id) ?? []
      // Nur eine eindeutige Antwort auf eine gestellte Frage zählt.
      if (entry.row.stays || given.length !== 1) continue
      if (given[0]?.choice === 'remove') {
        answered.push(entry.path)
        continue
      }
      if (!(await chooseFor(entry, page, current)) || !current()) return false
    }
    return true
  }

  /** Nacheinander: Kopieren auf ein anderes Laufwerk wird nebeneinander nicht schneller. */
  async function moveAll(
    valid: () => boolean,
    effects?: QuitEffects
  ): Promise<{ name: string; reason: KeepRefusal } | 'aborted' | undefined> {
    const end = ending.signal
    const signal = AbortSignal.any([end, stopping.signal])
    // Noch höchstens eine Prüffrist auf die Stopp-Ergebnisse warten, beim Systemende gar nicht.
    const stopReport = effects && {
      outcome: effects.session,
      afterCancel: () => AbortSignal.any([end, AbortSignal.timeout(limits.lookMs)])
    }
    // Alle Fenster sofort freigeben. Die bereits gestarteten Stopps liefern ihren Hinweis später.
    const hide = () => {
      if (signal.aborted && !end.aborted) effects?.moveCancelled?.()
      parts.showMoving([])
    }
    signal.addEventListener('abort', hide, { once: true })
    try {
      for (const [index, { entry, place }] of kept.entries()) {
        if (signal.aborted || !valid()) return 'aborted'
        parts.showMoving(kept.slice(index).map((one) => one.entry.row.name))
        const result = await keeping.move(entry.path, place, {
          signal,
          endOwn: true,
          valid,
          ...(stopReport && { stopReport })
        })
        if ('reason' in result) return { name: entry.row.name, reason: result.reason }
        effects?.sandbox('moved')
        parts.moved(entry.path)
      }
      // Auch wenn das letzte beim Abbruch schon fertig wurde: Die App endet dann nicht.
      return signal.aborted ? 'aborted' : undefined
    } finally {
      signal.removeEventListener('abort', hide)
      if (!signal.aborted) hide()
    }
  }

  async function moveKept(
    transition: symbol,
    valid: () => boolean = () => true,
    effects?: QuitEffects
  ): Promise<boolean> {
    const { signal } = ending
    const current = () => !signal.aborted && valid()
    if (!current()) return false
    const [first] = kept
    if (!first) return true
    stopping = new AbortController()
    const closed = await parts.closeWindows((folder) => kept.some(({ entry }) => entry.inside(folder)), transition)
    if (!current()) {
      if (!closed) effects?.sandbox('failed')
      return false
    }
    const work = closed
      ? moveAll(valid, effects)
      : Promise.resolve({ name: first.entry.row.name, reason: 'running' as const })
    moving = work
    return finishMove(await work, current, effects)
  }

  async function finishMove(
    problem: Awaited<ReturnType<typeof moveAll>>,
    current: () => boolean,
    effects?: QuitEffects
  ): Promise<boolean> {
    if (typeof problem === 'object' && problem.reason !== 'aborted') {
      effects?.sandbox('failed')
      if (current()) await parts.refused(problem.name, problem.reason)
      return false
    }
    if (!current()) return false
    // Nur „Abbrechen“ beim Verschieben bleibt hier übrig. Ein Umzug kann bereits fertig sein.
    if (problem) effects?.notify()
    return !problem
  }

  async function removeAll(signal: AbortSignal): Promise<void> {
    // Bricht das Ende der Sitzung ein Verschieben ab, räumt es erst seine Kopie weg.
    await untilAborted(moving, signal, undefined)
    const listed = await untilAborted(all(), signal, [])
    // Was in der Rückfrage stand, geht nur mit Zusage: Eine Shell darin hat bis hier geendet und fiele nicht mehr auf.
    const untouched = new Set(asked.map((entry) => entry.path))
    const held = asked.filter(({ row }) => row.stays).map(({ path }) => parts.deletion.noteForeignWriter(path))
    await Promise.all([
      ...held,
      ...listed.map(async ({ path }) => {
        if (agreed.has(path)) return void (await parts.deletion.remove(path, signal))
        if (unlisted || untouched.has(path)) return
        await untilAborted(parts.closeIdle(path), signal, undefined)
        await parts.deletion.removeUnchanged(path, signal)
      })
    ])
  }

  return {
    /** Ob beim Beenden wegen einer Sandbox zu fragen sein kann; ohne Warten. */
    mayAsk: isActive,
    look,
    choosePlaces,
    moveKept,
    /**
     * „Abbrechen“ beim Verschieben: Es hört an der nächsten sicheren Stelle auf, und `moveKept` ergibt `false`. Schon
     * verschobene bleiben am neuen Ort; von der angehaltenen liegt alles noch am alten.
     */
    stopMoving: (): void => stopping.abort(),
    /** Das Beenden ist beschlossen: Ab jetzt gilt, was der Nutzer beantwortet hat. */
    confirm(): void {
      if (!ending.signal.aborted) agreed = new Set(answered)
    },
    /** Das Beenden ist abgebrochen oder beginnt neu: Keine Antwort gilt mehr. */
    withdraw,
    /** Die Sitzung von Windows endet: Ein Verschieben bricht ab, und keine Antwort gilt mehr nachträglich. */
    sessionEnds: (): void => ending.abort(),
    name: 'sandboxes.delete',
    /** Der Schritt des Beendens, nach dem Leeren der Terminals. Ein Versprechen nur, wenn es Sandboxes geben kann. */
    shutdown(): Promise<void> | undefined {
      if (!isActive()) return undefined
      return removeAll(AbortSignal.timeout(limits.removeMs))
    }
  }
}

export type SandboxesAtQuit = ReturnType<typeof createSandboxesAtQuit>
