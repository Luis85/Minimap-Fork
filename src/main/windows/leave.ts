/**
 * Fragt die Oberfläche eines Fensters, ob es sich schließen lässt. Sie fragt
 * bei ungespeicherten Änderungen nach und antwortet erst, wenn der Nutzer
 * entschieden hat.
 */
import type { DraftReference } from '../../shared/markdown-draft'
import type { AbsolutePath } from '../../shared/brands'
import { app } from '../../shared/contract/app'
import { messages } from '../../shared/i18n/current'
import { publish } from '../page/publish'
import type { Page } from '../ports/page'
import type { DialogHost } from '../ports/host-dialog'
import { windowQuestions } from '../page/window-question'
import type { ScopeOf } from '../page/window-scope'

/** Antwortet die Oberfläche nicht, fragt das System, ob das Fenster trotzdem schließen soll. */
async function askNatively(contents: Page, dialog: Pick<DialogHost, 'message'>): Promise<boolean> {
  const text = messages().dialogs.leaveUnanswered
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

/**
 * Die Rückfrage vor dem Schließen mit ihren offenen Fragen: ein Zustand für alle Fenster, im Zusammenbau gebaut
 * (technik/170). Ein Fenster, das schließt, abstürzt oder neu lädt, hat nichts mehr zu verlieren.
 */
export function createLeave(discard?: (root: AbsolutePath, draft: DraftReference) => void) {
  const questions = windowQuestions<boolean | DraftReference[]>(true)
  const pending = new Map<number, DraftReference[]>()

  /** `true`: Das Fenster darf sich schließen. */
  function askToLeave(contents: Page, dialog: Pick<DialogHost, 'message'>, scopeOf: ScopeOf): Promise<boolean> {
    if (contents.isDestroyed()) return Promise.resolve(true)
    const id = contents.id
    pending.delete(id)
    if (contents.isCrashed() || contents.isLoading()) {
      return Promise.resolve(true)
    }
    return questions
      .ask(
        contents,
        scopeOf,
        (requestId) => publish(contents, app.leaveRequested, requestId),
        () => askNatively(contents, dialog)
      )
      .then((answer) => {
        if (typeof answer === 'boolean') return answer
        pending.set(id, answer)
        return true
      })
  }

  return {
    /** Erst nach allen Rückfragen (andere Fenster, Shells, Sessions) ist die Entscheidung endgültig. */
    closed(id: number, root: AbsolutePath | undefined) {
      const drafts = pending.get(id)
      pending.delete(id)
      if (root && drafts) for (const draft of drafts) discard?.(root, draft)
    },
    askToLeave,
    /** Nur das Fenster, das gefragt wurde, antwortet. */
    answerLeave(requestId: number, allowed: boolean, from: Pick<Page, 'id'>, drafts?: DraftReference[]) {
      questions.answer(requestId, allowed && drafts ? drafts : allowed, from)
    }
  }
}

export type Leave = ReturnType<typeof createLeave>
