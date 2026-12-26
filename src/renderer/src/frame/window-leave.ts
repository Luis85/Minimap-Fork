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
import { leave, type ViewLeaving } from './leaving'
import type { LeaveDecision, LeaveDraft } from './view-contract'

/** Eine alte Anmeldung: `revoke` nimmt die Zustimmung zurück, `acknowledge` meldet eine stehende Rückfrage. */
export type LeaveCheck = (revoke: () => void, acknowledge: () => void) => Promise<boolean>

interface WindowLeaveParts {
  answer(answer: { requestId: number; allowed: boolean; drafts?: LeaveDraft[] }): void
  /** Eine Rückfrage steht: Das System fragt nicht dazwischen (`app.checkingLeave`). */
  asking(requestId: number): void
  /** Die Rückfrage zu den offenen Dateien, ohne die Felder in `except`; `undefined`: Abbrechen. */
  files(except: ReadonlySet<PaneId>): Promise<LeaveDecision[] | undefined>
}

/** Ein Ablauf; fragt der Hauptprozess währenddessen noch einmal, gilt er für beide Fragen. */
interface Round {
  ids: number[]
  asking: boolean
  revoked: boolean
  approved: boolean
  drafts: LeaveDraft[]
}

export function createWindowLeave({ answer, asking, files }: WindowLeaveParts) {
  const checks = new Set<LeaveCheck>()
  let views: Pick<ViewLeaving, 'atWindow' | 'answered' | 'busy' | 'queued' | 'fail'> | undefined
  /** Der Ablauf, der gerade Ansichten aus dem Register fragt. */
  let running: Round | undefined

  function acknowledge(round: Round): void {
    round.asking = true
    round.ids.forEach(asking)
  }

  function revoke(round: Round): void {
    round.revoked = true
    if (round.approved) for (const requestId of round.ids) answer({ requestId, allowed: false })
  }

  /** `asked`: Mindestens eine Ansicht aus dem Register wird gefragt. Sonst läuft alles wie vor ihr. */
  function decide(round: Round, asked: boolean): Promise<boolean> {
    const hold = { asking: () => acknowledge(round), revoke: () => revoke(round) }
    return leave({
      questions: () => views?.atWindow() ?? [],
      hold,
      async older() {
        for (const check of checks) if (!(await check(hold.revoke, hold.asking))) return undefined
        return files(views?.answered() ?? new Set())
      },
      // Ohne Ansicht aus dem Register wird auch nach einem Widerruf noch gespeichert, was der Nutzer speichern wollte.
      current: () => !(asked && round.revoked),
      act(decisions) {
        // Mehr nähme der Vertrag nicht an, und das Fenster bekäme keine Antwort. Was fehlt, bleibt als Sicherung liegen.
        round.drafts = decisions.flatMap(({ drafts = [] }) => drafts).slice(0, MAX_STORED_PANES)
      },
      fail: views?.fail ?? (() => undefined)
    })
  }

  function request(requestId: number): void {
    if (running) {
      running.ids.push(requestId)
      if (running.asking) asking(requestId)
      return
    }
    const round: Round = { ids: [requestId], asking: false, revoked: false, approved: false, drafts: [] }
    const asked = !!views?.atWindow().length
    if (asked) running = round
    // Eine Rückfrage eines anderen Weges steht schon: Diese wartet auf ihre Antwort.
    if (asked && views?.busy()) acknowledge(round)
    const decided = asked && views ? views.queued(() => decide(round, true)) : decide(round, false)
    void decided
      .catch(() => false)
      .then((result) => {
        if (running === round) running = undefined
        round.approved = result && !round.revoked
        const drafts = round.approved && round.drafts.length ? { drafts: round.drafts } : {}
        for (const id of round.ids) answer({ requestId: id, allowed: round.approved, ...drafts })
      })
  }

  return {
    /** Fragt `check` vor dem Schließen des Fensters und dem Beenden, vor den offenen Dateien; zurück kommt das Abmelden. */
    addCheck(check: LeaveCheck): () => void {
      checks.add(check)
      return () => checks.delete(check)
    },
    connectViews(connected: NonNullable<typeof views>): void {
      views = connected
    },
    request
  }
}
