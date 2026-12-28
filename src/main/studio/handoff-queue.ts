/**
 * Die Studio-Warteschlange der Aufträge im Hauptprozess (design-studio/17, Q10,
 * N5, N10, S5, S8). Ein Auftrag entsteht genau einmal im Arbeitsordner der
 * empfangenden Session; die App tippt den Verweis in das Terminal, an dem sie
 * hängt, wie der Nutzer: kein zweiter Prozess, keine Hook. Bei *frei* sofort,
 * bei *läuft* und *braucht dich* steht er als „Wartet“ und geht hinaus, sobald
 * sie *frei* ist; „Zurückhalten“ bricht ab. Höchstens ein wartender Auftrag je
 * Session. Was wartet, hält nur dieser Lauf der App: Ein „Wartet“ im Journal
 * aus einem früheren Lauf gilt als „Zurückgehalten“ und geht nie von selbst.
 * Abschalten beendet auch die laufende Vorbereitung. Bereits angelegte Dateien
 * bleiben zurückgehalten, bereits bestätigtes Enter zählt als gesendet.
 *
 * Getippt wird wie beim Umbenennen (`src/main/rename/index.ts`): erst wenn die
 * Eingabe leer ist, Enter getrennt und erst, wenn genau der Verweis darin steht.
 * Während getippt wird, hält die App dieselbe Sperre wie `/rename`.
 *
 * Geht das Journal nicht zu schreiben, antwortet die Warteschlange mit `failed`,
 * nie mit einer Ausnahme. Was nicht ins Journal kam, geht nicht hinaus und
 * zeigt sich als „Zurückgehalten“; nur ein schon gesendeter Verweis bleibt für
 * diesen Lauf „Gesendet“ (nach einem Neustart „Zurückgehalten“).
 */
import { relative, sep } from 'node:path'
import { gitFolder } from '../../shared/git/worktrees'
import { entryInside, type PathPlatform } from '../../shared/path-containment'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { Refused } from '../../shared/file-problem'
import type { HandoffResult } from '../../shared/contract/studio-handoffs'
import { promptReaderOf, type PromptReader } from '../../shared/rename/prompt-screen'
import { sessionByAnyId, type Session } from '../../shared/session'
import type { ListedNow } from '../../shared/sessions/listed-activity'
import {
  deliveryStep,
  handoffPath,
  type HandoffRecord,
  type HandoffState,
  type HandoffWords,
  type ResultWay
} from '../../shared/studio/handoff'
import { receivesStudioFeedback } from '../../shared/studio/session-target'
import { fileSourceRoot } from '../../shared/studio/source-root'
import type { TerminalScreen } from '../../shared/terminal'
import { poll } from '../../shared/util/follow'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Logger } from '../ports/logger'
import type { HandoffJournal } from '../ports/studio-profile'
import { freezeHandoff, type HandoffRequest } from './handoff-write'

/** Das `claude attach` einer Session in der App, genau das, was beim Fragen lief. */
interface HandoffTerminal {
  screen(): Promise<TerminalScreen | undefined>
  /** `false`: Dieses `attach` läuft nicht mehr. */
  write(data: string): boolean
}

type SessionFacts = Pick<Session, 'id' | 'replaces' | 'cwd' | 'worktree' | 'worktreeRemoved' | 'kind' | 'providerId'> &
  Partial<Pick<Session, 'archived'>>

export interface HandoffQueueParts {
  files: EnvironmentFiles
  journal: HandoffJournal
  sessionsOf(environment: AbsolutePath): Promise<SessionFacts[]>
  /** Der zuletzt gesehene Stand aus `claude agents`, ohne neue Abfrage. */
  listedNow(sessionId: SessionId): Promise<ListedNow | undefined>
  /** Mit einer Abfrage, die erst jetzt beginnt; unmittelbar vor dem Tippen. */
  listedAfresh(sessionId: SessionId): Promise<ListedNow | undefined>
  terminalOf(sessionId: SessionId): HandoffTerminal | undefined
  /** Die App setzt die Session gerade fort oder beendet sie. */
  isChanging(sessionId: SessionId): boolean
  /** Dieselbe Sperre wie `/rename` (`terminals.beginRename`): nie zwei, die zugleich in die Eingabe tippen. */
  beginTyping(sessionId: SessionId): boolean
  endTyping(sessionId: SessionId): void
  platform: PathPlatform
  words(): HandoffWords
  /**
   * Wie das Ergebnis eines Auftrags an diese Session zurückkommt (design-studio/24):
   * über `report_result` (der Agent schreibt die Datei dann nicht) oder über die Datei.
   */
  resultWay?: ((session: SessionId) => ResultWay) | undefined
  now(): Date
  pause(ms: number): Promise<void>
  /** Das Journal einer Umgebung hat sich geändert. */
  changed(environment: AbsolutePath): void
  log: Pick<Logger, 'error'>
  /** Abstand des Nachsehens, solange etwas wartet. */
  pollMs?: number
}

/** So oft sieht die App nach, bis der Verweis in der Eingabe steht, und der Abstand dazwischen. */
const LOOKS = 20
const LOOK_EVERY_MS = 150
const POLL_MS = 1_000

type Typed = 'sent' | 'wait' | 'stuck'

type Target = Pick<HandoffRecord, 'id' | 'prototype' | 'session'>
interface Preparation extends Target {
  environment: AbsolutePath
  key: symbol
  result?: Promise<HandoffResult>
}

const stopped: Refused<'failed'> = { reason: 'failed' }

/** Der Ordner des Fensters relativ zum Arbeitsordner einer Session im Worktree, mit `/` (D33). */
const windowFrom = (cwd: string, environment: AbsolutePath): string => relative(cwd, environment).split(sep).join('/')

export function createHandoffQueue(parts: HandoffQueueParts) {
  const { journal, log } = parts
  /** Was in diesem Lauf der App wartet, nach Auftrags-ID; nur das geht von selbst hinaus (N5). */
  const live = new Map<string, { environment: AbsolutePath; key: symbol }>()
  /** Auch die Vorprüfung von „Fortsetzen und senden“ und „Übernehmen“ zählt beim Abschalten. */
  const preparing = new Map<string, Preparation>()
  let disposed = false
  /** Der laufende Versuch je Auftrag: Nie zwei zugleich, sonst tippte die App den Verweis zweimal. */
  const inflight = new Map<string, Promise<boolean>>()
  /** Was in diesem Lauf gilt, aber nicht ins Journal kam: nach Enter „Gesendet“, nie ein zweites Tippen. */
  const unsaved = new Map<string, HandoffState>()
  /** Dateien dieses Laufs, deren Eintrag im Journal scheiterte: Ein zweites „Senden“ übernimmt sie, wenn sie passen. */
  const unjournaled = new Map<string, { createdAt: string; workFolder: AbsolutePath }>()
  let poller: ReturnType<typeof poll> | undefined

  /** Beim ersten Zustellversuch steht derselbe Auftrag noch in beiden Listen. */
  const runningKeys = () => [...new Set([...preparing.values(), ...live.values()].map(({ key }) => key))]

  const recordOf = (environment: AbsolutePath, id: string): HandoffRecord | undefined =>
    journal.of(environment).find((record) => record.id === id)

  /** Der Stand, wie die Oberfläche ihn sieht: ein „Wartet“ aus einem früheren Lauf ist „Zurückgehalten“. */
  function shown(record: HandoffRecord): HandoffRecord {
    const kept = unsaved.get(record.id)
    if (kept) return { ...record, state: kept }
    return record.state === 'waiting' && !live.has(record.id) ? { ...record, state: 'held' } : record
  }

  function save(
    environment: AbsolutePath,
    record: HandoffRecord,
    state: HandoffState
  ): HandoffRecord | Refused<'failed'> {
    const next = { ...record, state, updatedAt: parts.now().toISOString() }
    // Erst `live`, dann das Journal: Scheitert das Schreiben nach Enter, tippt die App nie ein zweites Mal.
    // Beim Anlegen bleibt es derselbe Auftrag. Erneutes Zustellen nach Zurückhalten bekommt eine neue Marke.
    if (state === 'waiting') live.set(record.id, { environment, key: preparing.get(record.id)?.key ?? Symbol() })
    else live.delete(record.id)
    const put = journal.put(environment, next)
    if ('reason' in put) {
      log.error('Studio: Zustelljournal schreiben', `${record.id}: ${state}`)
      // Ohne Journal geht nichts hinaus; nur ein schon getipptes „Gesendet“ gilt in diesem Lauf.
      live.delete(record.id)
      if (state === 'sent') unsaved.set(record.id, state)
    } else unsaved.delete(record.id)
    if (!disposed) {
      parts.changed(environment)
      syncPoller()
    }
    return 'reason' in put ? put : next
  }

  /** Der Stand nach einer Aktion des Nutzers für die Oberfläche; `failed`, wenn das Journal nicht ging. */
  function answer(saved: HandoffRecord | Refused<'failed'>): HandoffResult {
    return 'reason' in saved ? saved : { ok: true, state: saved.state }
  }

  /** Die Session unter ihrer heutigen ID: Nach `/bg` oder `/clear` läuft sie unter einer neuen weiter. */
  async function sessionNow(environment: AbsolutePath, id: SessionId): Promise<SessionFacts | undefined> {
    return sessionByAnyId(await parts.sessionsOf(environment), id)
  }

  /** Sieht nach, bis `matches` passt. `false`: Es passte nie. */
  async function appears(terminal: HandoffTerminal, matches: (screen: TerminalScreen) => boolean): Promise<boolean> {
    for (let look = 0; look < LOOKS; look += 1) {
      await parts.pause(LOOK_EVERY_MS)
      if (disposed) return false
      const screen = await terminal.screen()
      if (screen && matches(screen)) return true
    }
    return false
  }

  /** Tippt den Verweis und Enter. `wait`: noch nicht (nicht frei, Eingabe nicht leer); `stuck`: getippt, aber nicht gesendet. */
  async function typeReference(
    environment: AbsolutePath,
    record: HandoffRecord,
    sessionId: SessionId,
    { terminal, input }: { terminal: HandoffTerminal; input: PromptReader }
  ): Promise<Typed> {
    const listed = await parts.listedAfresh(sessionId)
    if (disposed || !input.isFree(listed) || parts.isChanging(sessionId)) return 'wait'
    const before = await terminal.screen()
    if (!before || !input.showsEmptyPrompt(before, listed.name)) return 'wait'
    // „Zurückhalten“ während des Nachsehens bricht ab.
    if (!live.has(record.id) || recordOf(environment, record.id)?.state !== 'waiting') return 'wait'
    const prompt = parts.words().prompt(record.path)
    if (!terminal.write(prompt)) return 'wait'
    const typed = await appears(terminal, (screen) => input.holdsCommand(screen, prompt, listed.name))
    // Zurückgehalten, während der Verweis erschien: Er bleibt ungesendet in der Eingabe.
    if (!typed || !live.has(record.id) || !terminal.write('\r')) return 'stuck'
    return 'sent'
  }

  /** Versucht einen wartenden Auftrag zuzustellen. `true`: erledigt (gesendet oder nicht mehr wartend). */
  async function attemptNow(id: string): Promise<boolean> {
    const environment = live.get(id)?.environment
    if (!environment) return true
    const record = recordOf(environment, id)
    if (!record || shown(record).state !== 'waiting') {
      live.delete(id)
      return true
    }
    const known = await sessionNow(environment, record.session)
    if (disposed) return true
    const session = known?.id ?? record.session
    const input = promptReaderOf(known?.providerId)
    const terminal = parts.terminalOf(session)
    const facts = { listed: await parts.listedNow(session), attached: !!terminal, changing: parts.isChanging(session) }
    if (disposed || deliveryStep(facts) !== 'type' || !terminal || !input || !parts.beginTyping(session)) return false
    let typed: Typed
    try {
      typed = await typeReference(environment, record, session, { terminal, input })
    } finally {
      parts.endTyping(session)
    }
    if (typed === 'wait') return false
    // Zurückgehalten oder verworfen, während getippt wurde: Der Nutzer hat schon entschieden.
    if (typed === 'stuck' && !live.has(id)) return true
    // Getippt, aber Enter ging nicht: nie ein zweites Mal tippen, der Nutzer entscheidet.
    save(environment, recordOf(environment, id) ?? record, typed === 'sent' ? 'sent' : 'held')
    return true
  }

  /**
   * Ein Versuch je Auftrag zur selben Zeit. `join`: auf einen laufenden warten
   * und danach selbst versuchen (Senden, Fortsetzen); sonst überspringen (Nachsehen).
   */
  async function attempt(id: string, join = false): Promise<boolean> {
    const running = inflight.get(id)
    if (running) {
      if (!join) return false
      await running
      if (inflight.has(id)) return false
    }
    const job = attemptNow(id)
    inflight.set(id, job)
    try {
      return await job
    } finally {
      if (inflight.get(id) === job) inflight.delete(id)
    }
  }

  async function attemptAll(): Promise<boolean> {
    let done = true
    for (const id of [...live.keys()]) {
      // Eine Ausnahme bei einem Auftrag hält die übrigen nicht auf.
      const one = await attempt(id).catch((error: unknown) => {
        log.error('Studio: Auftrag zustellen', error)
        return false
      })
      done = one && done
    }
    return done
  }

  /** Was sich an den wartenden Sessions zeigt; ändert es sich, versucht die App zuzustellen. */
  async function look(): Promise<string> {
    const seen: string[] = []
    for (const [id, { environment }] of live) {
      const record = recordOf(environment, id)
      if (!record) continue
      const session = (await sessionNow(environment, record.session).catch(() => undefined))?.id ?? record.session
      if (disposed) break
      // Was sich nicht abfragen lässt, zählt als unbekannt; die übrigen Aufträge gehen weiter.
      const listed = await parts.listedNow(session).catch(() => undefined)
      if (disposed) break
      seen.push(`${id}:${listed?.status}:${listed?.location}:${!!parts.terminalOf(session)}`)
    }
    return seen.join('|')
  }

  function syncPoller(): void {
    if (live.size && !poller) {
      poller = poll({
        look,
        apply: () => attemptAll(),
        ms: parts.pollMs ?? POLL_MS,
        failed: (error) => log.error('Studio: Auftrag zustellen', error)
      })
    } else if (!live.size && poller) {
      poller.close()
      poller = undefined
    }
  }

  /** Höchstens ein wartender Auftrag je Session (N5). */
  function waitingFor(environment: AbsolutePath, session: SessionId, except: string): boolean {
    return journal
      .of(environment)
      .some((record) => record.id !== except && record.session === session && live.has(record.id))
  }

  /** Zwei Klicks auf denselben Auftrag teilen sich die Arbeit und erfahren beide, wenn sie abbricht. */
  async function prepare(
    environment: AbsolutePath,
    target: Target,
    start: () => Promise<HandoffResult>
  ): Promise<HandoffResult> {
    const { id, prototype, session } = target
    const current = preparing.get(id)
    if (current) return current.environment === environment && current.result ? current.result : { reason: 'gone' }
    const work: Preparation = { environment, id, prototype, session, key: live.get(id)?.key ?? Symbol() }
    preparing.set(id, work)
    work.result = run()
    return work.result

    async function run(): Promise<HandoffResult> {
      try {
        const result = await start()
        // Auch „Zurückgehalten“ mit ok würde im Fenster die Session fortsetzen.
        return disposed ? stopped : result
      } catch (error) {
        if (disposed) return stopped
        throw error
      } finally {
        preparing.delete(id)
      }
    }
  }

  async function recipient(environment: AbsolutePath, id: SessionId, requestId: string) {
    const session = await sessionNow(environment, id)
    if (disposed) return stopped
    if (!session) return { reason: 'no-session' } as const
    if (!receivesStudioFeedback(session)) return { reason: 'unsupported-session' } as const
    if (waitingFor(environment, session.id, requestId)) return { reason: 'queued' } as const
    return session
  }

  /** Mit Werkzeug schreibt der Hauptprozess das Ergebnis, sonst der Agent (S8). */
  function deliveryWords(via: ResultWay | undefined): HandoffWords {
    const words = parts.words()
    return via?.kind === 'tool' ? { ...words, resultHint: words.toolHint } : words
  }

  /**
   * Der Arbeitsordner der Session: ihr Worktree, sonst der Ordner des Fensters
   * (Spike 07 §5); dazu wo sie darin arbeitet (D33: aus dem Worktree der Weg
   * zurück in den Ordner des Fensters).
   */
  function sessionPlace(environment: AbsolutePath, session: SessionFacts) {
    const { root, where } = fileSourceRoot(environment, session)
    const cwdEntry = entryInside(root, session.cwd, parts.platform) ?? ''
    if (where !== 'session') return { where, workFolder: environment, place: { cwdEntry } }
    const place = { cwdEntry, windowFromCwd: windowFrom(session.cwd, environment) }
    return { where, workFolder: gitFolder(root), place }
  }

  /** Ein „Übernehmen“ hat keine Rückmeldung, die `report_result` melden könnte: Sein Ergebnis kommt über die Datei. */
  const resultWayOf = (request: HandoffRequest, session: SessionId): ResultWay | undefined =>
    request.apply ? undefined : parts.resultWay?.(session)

  async function freezeForSession(environment: AbsolutePath, request: HandoffRequest, session: SessionFacts) {
    const { where, workFolder, place } = sessionPlace(environment, session)
    const path = handoffPath(request.id, place.cwdEntry)
    const earlier = unjournaled.get(request.id)
    const createdAt = earlier?.createdAt ?? parts.now().toISOString()
    const via = resultWayOf(request, session.id)
    // Das Lesen kann den Abbau überdauern. Vor dem Anlegen fragt auch der Datei-Port noch einmal.
    const files: EnvironmentFiles = {
      ...parts.files,
      makeFolder: async (...args) => (disposed ? stopped : parts.files.makeFolder(...args)),
      createExclusive: async (folder, entry, text, allowed, mode) => {
        if (disposed) return stopped
        const canPublish = async () => (!allowed || (await allowed())) && !disposed
        return parts.files.createExclusive(folder, entry, text, canPublish, mode)
      }
    }
    const written = await freezeHandoff(files, environment, workFolder, request, {
      createdAt,
      words: deliveryWords(via),
      adopt: earlier?.workFolder === workFolder,
      place
    })
    if ('reason' in written) return written
    return { path, where, via, createdAt, workFolder }
  }

  async function create(
    environment: AbsolutePath,
    request: HandoffRequest,
    sessionId: SessionId
  ): Promise<HandoffResult> {
    const session = await recipient(environment, sessionId, request.id)
    if (disposed) return stopped
    if ('reason' in session) return session
    const frozen = await freezeForSession(environment, request, session)
    if ('reason' in frozen) return frozen
    const { path, where, via, createdAt, workFolder } = frozen
    const notes = request.items.map(({ note }) => note)
    const record: HandoffRecord = {
      id: request.id,
      prototype: request.prototype,
      session: session.id,
      notes,
      state: 'waiting',
      path,
      where,
      updatedAt: createdAt,
      ...(via && { via }),
      ...(request.apply && { apply: { ...request.apply } })
    }
    // Ist die Datei schon veröffentlicht, bleibt sie auch nach dem Abbau im Journal auffindbar.
    const saved = save(environment, record, disposed ? 'held' : 'waiting')
    if (disposed) return stopped
    if ('reason' in saved) {
      unjournaled.set(request.id, { createdAt, workFolder })
      return saved
    }
    unjournaled.delete(request.id)
    await attempt(record.id, true)
    return { ok: true, state: shown(recordOf(environment, record.id) ?? record).state }
  }

  return {
    /** Die Aufträge der Umgebung für die Oberfläche, der jüngste zuerst. */
    of: (environment: AbsolutePath): HandoffRecord[] => journal.of(environment).map(shown),

    /**
     * „Senden“ aus der Vorschau: legt den Auftrag im Arbeitsordner der Session
     * an und stellt ihn zu, sobald sie *frei* ist. Die ID entsteht mit der
     * Vorschau; ein zweiter Klick ändert nichts. Beim „Übernehmen“ liest
     * `readApply` das Designsystem erst nach der Anmeldung des Auftrags.
     */
    async send(
      environment: AbsolutePath,
      request: HandoffRequest,
      session: SessionId,
      readApply?: () => Promise<NonNullable<HandoffRequest['apply']> | Refused<'gone'>>
    ): Promise<HandoffResult> {
      if (disposed) return stopped
      const known = recordOf(environment, request.id)
      if (known && !preparing.has(request.id)) return { ok: true, state: shown(known).state }
      return prepare(environment, { id: request.id, prototype: request.prototype, session }, async () => {
        if (!readApply) return create(environment, request, session)
        const apply = await readApply()
        if (disposed) return stopped
        if ('reason' in apply) return apply
        return create(environment, { ...request, apply }, session)
      })
    },

    /**
     * „Senden“ an einem zurückgehaltenen Auftrag und „Fortsetzen und senden“:
     * Er wartet wieder und geht hinaus, sobald die Session *frei* ist.
     */
    async deliver(environment: AbsolutePath, id: string): Promise<HandoffResult> {
      if (disposed) return stopped
      const target = recordOf(environment, id)
      if (!target || target.state === 'sent' || target.state === 'discarded') return { reason: 'gone' }
      return prepare(environment, target, async () => {
        const session = await sessionNow(environment, target.session).catch(() => undefined)
        if (disposed) return stopped
        // Ohne Muster ihres Anbieters wartete der Auftrag für immer.
        if (session && !promptReaderOf(session.providerId)) return { reason: 'unsupported-session' }
        // Erst jetzt gelesen: Zwischen Stand und Speichern liegt kein `await`, sonst tippten zwei Klicks zweimal.
        const record = recordOf(environment, id)
        const state = record && shown(record).state
        if (!record || state === 'sent' || state === 'discarded') return { reason: 'gone' }
        if (!live.has(id)) {
          if (waitingFor(environment, record.session, id)) return { reason: 'queued' }
          const saved = save(environment, record, 'waiting')
          if ('reason' in saved) return saved
        }
        await attempt(id, true)
        poller?.now()
        return { ok: true, state: shown(recordOf(environment, id) ?? record).state }
      })
    },

    /** „Zurückhalten“: Ein wartender Auftrag geht nicht hinaus. Die Datei bleibt, wie sie ist (S8). */
    hold(environment: AbsolutePath, id: string): HandoffResult {
      if (disposed) return stopped
      const record = recordOf(environment, id)
      if (!record || shown(record).state !== 'waiting') return { reason: 'gone' }
      return answer(save(environment, record, 'held'))
    },

    /** „Verwerfen“: nur im Journal; die Datei bleibt, wie sie ist (S8). */
    discard(environment: AbsolutePath, id: string): HandoffResult {
      if (disposed) return stopped
      const record = recordOf(environment, id)
      const state = record && shown(record).state
      if (!record || state === 'sent' || state === 'discarded') return { reason: 'gone' }
      return answer(save(environment, record, 'discarded'))
    },

    /**
     * Wie viele Aufträge dieses Laufs vorbereitet werden, warten oder gerade getippt werden (N5, wie `pending`):
     * Arbeit, nach der Beenden und Abschalten des Studios fragen (erweiterungen/36).
     */
    running: (): number => runningKeys().length,
    runningKeys,

    /**
     * Ob für den Prototyp oder die Session in dieser Umgebung ein Auftrag
     * vorbereitet wird, wartet oder gerade getippt wird (N5): Gleich ist sie nicht
     * mehr frei. Die Token-Blöcke warten dann (design-systems/08, D23).
     */
    pending(environment: AbsolutePath, prototype: string, session: SessionId | undefined): boolean {
      const about = (one: { prototype: string; session: SessionId }) =>
        one.prototype === prototype || (session !== undefined && one.session === session)
      for (const one of preparing.values()) if (one.environment === environment && about(one)) return true
      for (const [id, { environment: of }] of live) {
        const record = of === environment ? recordOf(of, id) : undefined
        if (record && about(record)) return true
      }
      return false
    },

    dispose(): void {
      disposed = true
      preparing.clear()
      poller?.close()
      poller = undefined
      live.clear()
      unsaved.clear()
    }
  }
}

export type HandoffQueue = ReturnType<typeof createHandoffQueue>
