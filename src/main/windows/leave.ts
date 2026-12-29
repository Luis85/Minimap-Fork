/**
 * Fragt die Oberfläche eines Fensters, ob es sich schließen lässt. Sie fragt
 * bei ungespeicherten Änderungen nach und antwortet erst, wenn der Nutzer
 * entschieden hat.
 */
import type { DraftReference } from '../../shared/markdown-draft'
import type { AbsolutePath, ConnectionId } from '../../shared/brands'
import { app } from '../../shared/contract/app'
import { messages } from '../../shared/i18n/current'
import { publish } from '../page/publish'
import type { WindowConnection } from '../ports/connection'
import type { DialogHost } from '../ports/host-dialog'
import { windowQuestions } from '../page/window-question'
import type { ConnectionScope, ScopeOf } from '../page/connection-scope'

/** Warum die Seite geht: Ihr Fenster schließt, oder es lädt neu (erweiterungen/96). */
type Leaving = 'close' | 'reload'

/** Antwortet die Oberfläche nicht, fragt das System, ob das Fenster trotzdem schließen oder neu laden soll. */
async function askNatively(
  contents: WindowConnection,
  dialog: Pick<DialogHost, 'message'>,
  leaving: Leaving
): Promise<boolean> {
  const { leaveUnanswered, reloadUnanswered } = messages().dialogs
  const text = leaving === 'reload' ? reloadUnanswered : leaveUnanswered
  const response = await dialog.message(contents, {
    kind: 'question',
    message: text.message,
    detail: text.detail,
    buttons: [text.leave, text.stay],
    defaultId: 1,
    cancelId: 1
  })
  return response === 0
}

/** So lange hat eine Seite, um zu sagen, ob sie Ungespeichertes hat; niemand muss dafür etwas lesen. */
export const UNSAVED_WITHIN_MS = 2_000

/**
 * Die Rückfrage vor dem Schließen mit ihren offenen Fragen: ein Zustand für alle Fenster, im Zusammenbau gebaut
 * (architecture/94). Ein Fenster, das schließt, abstürzt oder neu lädt, hat nichts mehr zu verlieren.
 */
export function createLeave(discard?: (root: AbsolutePath, draft: DraftReference) => void) {
  const questions = windowQuestions<boolean | DraftReference[]>(true)
  const unsavedQuestions = windowQuestions<boolean | 'unknown'>(false)
  const pending = new Map<ConnectionId, DraftReference[]>()
  const approvals = new Map<ConnectionId, { requestId: number; transition: symbol; valid: boolean }>()

  const protectedPages = new Map<ConnectionId, { registration: number; scope: ConnectionScope; dispose(): void }>()
  let lastRegistration = 0

  /** Eine neue Eingabe überholt auch eine noch unbeantwortete Rückfrage und vorgemerkte Löschungen. */
  function protect(page: WindowConnection, scope: ConnectionScope): number {
    const registration = ++lastRegistration
    if (!scope.alive) return registration
    const id = page.id
    protectedPages.get(id)?.dispose()
    const previous = approvals.get(id)
    if (previous) answerLeave(previous.requestId, false, page)
    const entry = {
      registration,
      scope,
      dispose() {
        scope.disown(entry)
        if (protectedPages.get(id) === entry) protectedPages.delete(id)
      }
    }
    protectedPages.set(id, scope.own(entry))
    return registration
  }

  /** Nur die aktuelle Anmeldung ihres Bereichs darf den Schutz aufheben. */
  function release(scope: ConnectionScope, registration: number): void {
    for (const entry of protectedPages.values()) {
      if (entry.scope === scope && entry.registration === registration) return entry.dispose()
    }
  }

  /** Nur das Fenster, das gefragt wurde, antwortet. */
  function answerLeave(
    requestId: number,
    allowed: boolean,
    from: Pick<WindowConnection, 'id'>,
    drafts?: DraftReference[]
  ) {
    const approval = approvals.get(from.id)
    if (!allowed && approval?.requestId === requestId) {
      approvals.delete(from.id)
      pending.delete(from.id)
    }
    questions.answer(requestId, allowed && drafts ? drafts : allowed, from)
  }

  /** `true`: Das Fenster darf sich schließen oder, mit `leaving`, neu laden. */
  function askToLeave(
    contents: WindowConnection,
    dialog: Pick<DialogHost, 'message'>,
    scopeOf: ScopeOf,
    transition = Symbol(),
    leaving: Leaving = 'close'
  ): Promise<boolean> {
    if (contents.isClosed()) return Promise.resolve(true)
    const id = contents.id
    pending.delete(id)
    const approval = { requestId: 0, transition, valid: false }
    approvals.set(id, approval)
    if (contents.isCrashed() || (contents.isLoading() && !protectedPages.has(id))) {
      approval.valid = true
      return Promise.resolve(true)
    }
    return questions
      .ask(
        contents,
        scopeOf,
        (requestId) => {
          approval.requestId = requestId
          if (leaving === 'reload') publish(contents, app.leaveForReload, requestId)
          publish(contents, app.leaveRequested, requestId)
        },
        () => askNatively(contents, dialog, leaving)
      )
      .then((answer) => {
        if (approvals.get(id) !== approval || answer === false) return false
        if (Array.isArray(answer)) pending.set(id, answer)
        approval.valid = true
        return true
      })
  }

  /**
   * Hat eine der Seiten Ungespeichertes, auch hinter einem Fenster im Tray? Der Nutzer sieht davon nichts. Eine
   * geschlossene oder abgestürzte Seite hat nichts mehr zu verlieren. `unknown`: Eine antwortet nicht, oder sie lädt
   * gerade; was sie vorher hatte, ist erst mit der neuen Seite weg.
   */
  async function hasUnsaved(pages: readonly WindowConnection[], scopeOf: ScopeOf): Promise<boolean | 'unknown'> {
    const ask = (page: WindowConnection): Promise<boolean | 'unknown'> | 'unknown' =>
      page.isLoading()
        ? 'unknown'
        : unsavedQuestions.ask(
            page,
            scopeOf,
            (requestId) => publish(page, app.unsavedQuestion, requestId),
            async () => 'unknown',
            UNSAVED_WITHIN_MS
          )
    const answers = await Promise.all(pages.filter((page) => !page.isClosed() && !page.isCrashed()).map(ask))
    return answers.includes(true) || (answers.includes('unknown') && 'unknown')
  }

  return {
    protect,
    release,
    registration: (page: WindowConnection) => protectedPages.get(page.id)?.registration,
    hasProtectedPage: () => protectedPages.size > 0,
    hasUnsaved,
    /** Nur das Fenster, das gefragt wurde, antwortet. */
    answerUnsaved: unsavedQuestions.answer,
    /** Erst nach allen Rückfragen (andere Fenster, Shells, Sessions) ist die Entscheidung endgültig. */
    closed(id: ConnectionId, root: AbsolutePath | undefined) {
      approvals.delete(id)
      const drafts = pending.get(id)
      pending.delete(id)
      if (root && drafts) for (const draft of drafts) discard?.(root, draft)
    },
    askToLeave,
    checkingLeave: questions.acknowledged,
    /** Eine spätere Einzelfrage darf nie die Zustimmung zum App-Ende ersetzen oder umgekehrt. */
    stillAllowed(page: WindowConnection, transition: symbol) {
      const approval = approvals.get(page.id)
      return page.isClosed() || (approval?.transition === transition && approval.valid)
    },
    answerLeave
  }
}

export type Leave = ReturnType<typeof createLeave>
