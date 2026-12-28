/**
 * Der eine Empfänger von `app.leaveRequested` (oberflaechen-architektur/23): Fenster schließen und App beenden. Er fragt
 * in dieser Folge jede Ansicht aus dem Register mit `leave`, auch ohne offenen Inhalt, dann die alten Anmeldungen der
 * Bereiche, die noch nicht umgezogen sind (`addCheck`), dann die offenen Dateien; erst danach wirkt eine Antwort.
 *
 * Der Client lässt nur die letzte Anmeldung gelten (`src/shared/contract/leave.ts`), darum darf es keinen zweiten geben.
 * Angemeldet wird `request` bis zum Umzug der Vorschau in `stores/editing.ts` (Ticket 51). Jeder Wurf zählt als Nein.
 */
import { MAX_STORED_PANES } from '../../../shared/contract/stored-layout'
import type { PaneId } from '../../../shared/pane'
import { answersTo, type UnsavedState } from './leave-answers'
import { leave, type GuardDecision, type ViewLeaving } from './leaving'
import type { LeaveDraft } from './view-contract'

/**
 * Eine alte Anmeldung: `revoke` nimmt die Zustimmung zurück, `acknowledge` meldet eine stehende Rückfrage. Fragt sie
 * mehrere Quellen nacheinander, antwortet sie je Quelle, damit jede Antwort ihren eigenen Stand nennt; `undefined`: Nein.
 */
type LeaveCheck = (
  revoke: () => void,
  acknowledge: () => void,
  reloads?: boolean
) => Promise<boolean | readonly GuardDecision[] | undefined>

/**
 * Wie eine alte Anmeldung eine neue Eingabe nach ihrer Antwort bemerkt: Sie nimmt die Zustimmung selbst zurück, oder sie
 * sagt, was gerade ungespeichert ist. Ohne Angabe fragt der Rahmen sie noch einmal, sobald eine Ansicht gesichert hat.
 */
type LaterInput = 'revokes' | (() => UnsavedState)

const unsavedAt = (later: LaterInput | undefined): UnsavedState => (typeof later === 'function' ? later() : [])

interface Registration {
  /** Bei später Anmeldung zählt nur, was beim Schließen gefragt würde. Ohne Argument die ganze Auskunft für E263. */
  unsaved: (observingWindow?: boolean) => boolean
  later: LaterInput | undefined
  /** Hält laufende Arbeit schon fest, während andere Bereiche noch fragen. */
  begin: (() => () => void) | undefined
}

interface WindowLeaveParts {
  /** Anmeldungen im Fenster. Die Beobachtung muss auch neu hinzugekommene Bereiche sehen. */
  checks: Map<LeaveCheck, Registration>
  answer(answer: { requestId: number; allowed: boolean; drafts?: LeaveDraft[] }): void
  /** Eine Rückfrage steht: Das System fragt nicht dazwischen (`app.checkingLeave`). */
  asking(requestId: number): void
  /** Die Rückfrage zu den offenen Dateien, ohne die Felder in `except`; `undefined`: Abbrechen. */
  files(except: ReadonlySet<PaneId>, asking: () => void): Promise<GuardDecision[] | undefined>
  /** Was davon gerade ungespeichert ist. */
  unsavedFiles(except: ReadonlySet<PaneId>): UnsavedState
  /** Hält eine Zustimmung nur bis zur nächsten Eingabe, während etwa ein zweites Fenster noch fragt. */
  observe(agreed: () => boolean, revoke: () => void): () => void
  /** Der Ablauf ist zu Ende: Das Fenster hat geantwortet, oder es bleibt offen. */
  ended(how: 'stays' | 'window'): void
}

/** Ein Ablauf; fragt der Hauptprozess währenddessen noch einmal, gilt er für beide Fragen. */
interface Round {
  ids: number[]
  reloads: boolean
  asking: boolean
  revoked: boolean
  approved: boolean
  drafts: LeaveDraft[]
  ends: Map<Registration, () => void>
}

export function createWindowLeave({ checks, answer, asking, files, unsavedFiles, ended, observe }: WindowLeaveParts) {
  const reloadChecks = new Set<(withdraw: () => void) => Promise<boolean>>()
  let invalidate: (() => void) | undefined
  let announcedReload: number | undefined
  let views: Pick<ViewLeaving, 'atWindow' | 'answered' | 'queued' | 'fail'> | undefined
  const answered = (): ReadonlySet<PaneId> => views?.answered() ?? new Set()
  /** Der Ablauf, der gerade die Ansichten fragt. */
  let running: Round | undefined
  /** Nur die jüngste Zustimmung darf ein Verwerfen im Fenster zurücknehmen. */
  let approval: Round | undefined
  let stop: (() => void) | undefined
  function stopObserving(): void {
    stop?.()
    stop = undefined
    approval = undefined
  }

  function acknowledge(round: Round): void {
    if (round.asking) return
    round.asking = true
    round.ids.forEach(asking)
  }

  function revoke(round: Round): void {
    if (round.revoked) return
    round.revoked = true
    if (!round.approved) return
    if (approval === round) {
      stopObserving()
      ended('stays')
    }
    for (const requestId of round.ids) answer({ requestId, allowed: false })
  }

  function begin(round: Round, entry: Registration): void {
    if (!entry.begin || round.ends.has(entry)) return
    try {
      round.ends.set(entry, entry.begin())
    } catch {
      revoke(round)
    }
  }

  function end(round: Round, entry: Registration): void {
    const stop = round.ends.get(entry)
    round.ends.delete(entry)
    try {
      stop?.()
    } catch {
      revoke(round)
    }
  }

  function decide(round: Round): Promise<boolean> {
    const hold = { asking: () => acknowledge(round), revoke: () => revoke(round) }
    const ask = async (check: LeaveCheck) => (await check(hold.revoke, hold.asking, round.reloads)) || undefined
    // Wer sich erst während der Dateifrage oder einer Sicherung anmeldet, hat keinen Widerruf bekommen.
    const asked: WindowLeaveParts['checks'] = new Map()
    let complete = false
    const covered = () =>
      !complete || [...checks].every(([check, entry]) => asked.get(check) === entry || !entry.unsaved(true))
    const unsaved = () => [
      ...[...checks.values()].flatMap(({ later }) => unsavedAt(later)),
      ...unsavedFiles(answered())
    ]
    return leave({
      questions: () => views?.atWindow() ?? [],
      hold,
      async older() {
        const decisions: GuardDecision[] = []
        for (const [check, entry] of checks) {
          const allowed = await ask(check)
          if (!allowed) return undefined
          asked.set(check, entry)
          decisions.push(...(allowed === true ? [{ of: unsavedAt(entry.later) }] : allowed))
        }
        complete = true
        const open = await files(answered(), hold.asking)
        return open && [...decisions, ...open]
      },
      async again() {
        for (const [check, entry] of checks) {
          if (entry.later) continue
          if (!(await ask(check))) return false
          asked.set(check, entry)
        }
        return true
      },
      unsaved,
      current: () => !round.revoked && covered(),
      act(decisions) {
        // Der Hauptprozess entscheidet erst nach allen Fenstern. Beim nächsten Auftrag ersetzt er diese Zustimmung.
        const accepted = [{ of: unsaved() }]
        stop = observe(() => answersTo(accepted, unsaved()) && covered(), hold.revoke)
        // Mehr nähme der Vertrag nicht an, und das Fenster bekäme keine Antwort. Was fehlt, bleibt als Sicherung liegen.
        round.drafts = decisions.flatMap(({ drafts = [] }) => drafts).slice(0, MAX_STORED_PANES)
      },
      fail: views?.fail ?? (() => undefined)
    })
  }

  async function start(round: Round): Promise<boolean> {
    for (const entry of checks.values()) begin(round, entry)
    if (round.revoked) return false
    // Steht die Rückfrage eines anderen Weges, wartet diese auf ihre Antwort und sagt es. Hängt er nur, fragt das System.
    const waits = (): void => acknowledge(round)
    return views?.atWindow().length ? views.queued(() => decide(round), waits) : decide(round)
  }

  function request(requestId: number): void {
    const reloads = announcedReload === requestId
    if (reloads) announcedReload = undefined
    if (running) {
      // Schließen und Neuladen haben verschiedene Fragen. Nie eine Zustimmung für den anderen Anlass verwenden.
      if (running.reloads !== reloads) return answer({ requestId, allowed: false })
      running.ids.push(requestId)
      if (running.asking) asking(requestId)
      return
    }
    stopObserving()
    const round: Round = {
      ids: [requestId],
      reloads,
      asking: false,
      revoked: false,
      approved: false,
      drafts: [],
      ends: new Map()
    }
    running = round
    void start(round)
      .catch(() => false)
      .then((result) => {
        for (const entry of round.ends.keys()) end(round, entry)
        if (running === round) running = undefined
        round.approved = result && !round.revoked
        if (round.approved) approval = round
        else stopObserving()
        ended(round.approved ? 'window' : 'stays')
        const drafts = round.approved && round.drafts.length ? { drafts: round.drafts } : {}
        for (const id of round.ids) answer({ requestId: id, allowed: round.approved, ...drafts })
      })
  }

  return {
    /** Fragt `check` vor dem Schließen des Fensters und dem Beenden, vor den offenen Dateien; zurück kommt das Abmelden. */
    addCheck(
      check: LeaveCheck,
      unsaved: Registration['unsaved'],
      later?: LaterInput,
      beginCheck?: Registration['begin']
    ): () => void {
      const previous = checks.get(check)
      if (running && previous) end(running, previous)
      const entry = { unsaved, later, begin: beginCheck }
      checks.set(check, entry)
      if (running) begin(running, entry)
      return () => {
        if (checks.get(check) !== entry) return
        checks.delete(check)
        if (running) end(running, entry)
      }
    },
    /** Eine reine Auskunft vor der Entscheidung, ob das Fenster offen bleiben soll (E263). */
    unsaved(): boolean {
      return (
        !!views?.atWindow().some(({ contents }) => contents.length > 0) ||
        [...checks.values()].some((check) => check.unsaved())
      )
    },
    answered,
    /** Vor dem Neuladen fragt das Fenster auch nach dem, was es beim Schließen gehen lässt (E273). */
    reload(requestId: number): void {
      announcedReload = requestId
    },
    /** Neue Bereiche und Eingaben nach der Antwort sind von der Zustimmung nicht gedeckt. */
    addReloadCheck(check: (withdraw: () => void) => Promise<boolean>): () => void {
      invalidate?.()
      reloadChecks.add(check)
      return () => reloadChecks.delete(check)
    },
    async confirmReload(revoke: () => void): Promise<boolean> {
      // Eine örtliche Frage ersetzt die vorherige, auch wenn sie selbst abgebrochen wird.
      invalidate?.()
      const withdraw = (): void => {
        if (invalidate !== withdraw) return
        invalidate = undefined
        revoke()
      }
      invalidate = withdraw
      for (const check of reloadChecks) if (!(await check(withdraw)) || invalidate !== withdraw) return false
      return true
    },
    connectViews(connected: NonNullable<typeof views>): void {
      views = connected
    },
    stopObserving,
    request
  }
}
