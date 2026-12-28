/**
 * Git-Läufe, die ein Fenster führt (git/10): Der Dienst kennt Umgebung und Kennung, das Fenster nennt seine `requestId`.
 * Hier hängen beide zusammen. Der Lauf endet mit seinem Fenster, dessen Terminal zeigt die Ausgabe und die Abfragen von
 * Git, und eine Rückfrage geht an seinen Menschen; danach beginnt derselbe Auftrag mit der Bestätigung noch einmal.
 */
import type { AbsolutePath } from '../../../../../shared/brands'
import type { GitAction, GitActionOutcome } from '../../../../../shared/git/git-actions'
import type { GitActions, GitAuthorization, GitQuestion } from '../../../../git'

/** Ein Auftrag aus einem Fenster: dessen `pageId`, die `requestId` der Anfrage und was das Fenster zeigt. */
export interface WindowGitRequest {
  page: number
  requestId: number
  current?(): boolean
  authorize?: GitAuthorization
  /** Fragt den Menschen am Fenster; ohne sie gilt jede Rückfrage als „Nein“. */
  confirm?(question: GitQuestion): Promise<boolean>
  publishing?(force: boolean): void
  output(data: string): void
  prompt(): void
}

interface Held {
  page: number
  environment: AbsolutePath
  cancelled: boolean
  /** Der laufende Teil; zwischen Rückfrage und Fortsetzung keiner. */
  id?: string
}

const cancelled: GitActionOutcome = { ok: false, reason: 'cancelled' }

export function windowGitRuns(actions: GitActions) {
  const held = new Map<string, Held>()
  let disposed = false
  const keyOf = (page: number, requestId: number) => `${page}:${requestId}`

  async function asked(action: GitAction, request: WindowGitRequest, hold: Held): Promise<GitActionOutcome> {
    const { environment } = hold
    const answers: GitQuestion[] = []
    const approval = {}
    let made: string | undefined
    const once = async (step: GitAction) => {
      const { id, done } = actions.start(environment, step, {
        ...(answers.length > 0 && { confirmed: true, answers }),
        ...(made !== undefined && { made }),
        ...(request.authorize && { authorize: request.authorize }),
        approval,
        window: {
          current: () => !hold.cancelled && request.current?.() !== false,
          prompt: request.prompt,
          ...(request.publishing && { publishing: request.publishing })
        }
      })
      hold.id = id
      const following = actions.follow(environment, id, request.output)
      try {
        return await done
      } finally {
        following?.dispose()
        delete hold.id
      }
    }
    for (;;) {
      const end = await once(action)
      if (end.ok) return end
      // Ohne Eingabe endet nur, was kein Fenster führt.
      if (end.reason === 'input-needed') return cancelled
      if (end.reason !== 'confirm') return end
      if (!(await (request.confirm?.(end.question) ?? false))) {
        if (!end.instead || hold.cancelled || request.current?.() === false) return end.declined
        const kept = await once(end.instead)
        if (kept.ok) return { ok: false, reason: 'cancelled', commitKept: true }
        return kept.reason === 'confirm' || kept.reason === 'input-needed' ? end.declined : kept
      }
      answers.push(end.question)
      made = end.made ?? made
    }
  }

  function cancel(hold: Held | undefined) {
    if (!hold) return
    hold.cancelled = true
    if (hold.id !== undefined) actions.cancel(hold.environment, hold.id)
  }
  function terminal(page: number, requestId: number) {
    const hold = held.get(keyOf(page, requestId))
    return hold?.id === undefined || hold.cancelled ? undefined : { environment: hold.environment, id: hold.id }
  }

  return {
    async run(environment: AbsolutePath, action: GitAction, request: WindowGitRequest): Promise<GitActionOutcome> {
      const key = keyOf(request.page, request.requestId)
      if (disposed) return cancelled
      if (held.has(key)) return { ok: false, reason: 'busy' }
      const hold: Held = { page: request.page, environment, cancelled: false }
      held.set(key, hold)
      try {
        return await asked(action, request, hold)
      } finally {
        held.delete(key)
      }
    },
    input(page: number, requestId: number, data: string): void {
      const run = terminal(page, requestId)
      if (run) actions.input(run.environment, run.id, data)
    },
    resize(page: number, requestId: number, cols: number, rows: number): void {
      const run = terminal(page, requestId)
      if (run) actions.resize(run.environment, run.id, cols, rows)
    },
    cancel: (page: number, requestId: number): void => cancel(held.get(keyOf(page, requestId))),
    /** Das Fenster schließt oder lädt neu: Was es führte, endet mit ihm. */
    cancelPage(page: number): void {
      for (const hold of held.values()) if (hold.page === page) cancel(hold)
    },
    dispose(): void {
      disposed = true
      for (const hold of held.values()) cancel(hold)
    }
  }
}
