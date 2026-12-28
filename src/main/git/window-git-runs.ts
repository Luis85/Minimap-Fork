/**
 * Git-Läufe, die ein Fenster führt (git/10): Der Dienst kennt Umgebung und Kennung, das Fenster nennt seine `requestId`.
 * Hier hängen beide zusammen. Der Lauf endet mit seinem Fenster, dessen Terminal zeigt die Ausgabe und die Abfragen von
 * Git, und eine Rückfrage geht an seinen Menschen; danach beginnt derselbe Auftrag mit der Bestätigung noch einmal.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { GitAction, GitActionOutcome } from '../../shared/git/git-actions'
import { messages } from '../../shared/i18n/current'
import type { GitActions } from './git-actions'
import type { GitAuthorization, GitConfirmNeeded, GitQuestion, GitRunEnd } from './git-run'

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

/** Was der Mensch über die Teile eines Auftrags schon bestätigte und was davon schon steht. */
interface Given {
  answers: GitQuestion[]
  approval: { given?: string }
  made?: string
}

const cancelled: GitActionOutcome = { ok: false, reason: 'cancelled' }

const holds = (hold: Held, request: WindowGitRequest) => !hold.cancelled && request.current?.() !== false
const isConfirm = (end: GitRunEnd): end is GitConfirmNeeded => !end.ok && end.reason === 'confirm'
/** Ein Ende, das das Fenster kennt. `input-needed` gibt es nur ohne Fenster. */
const settled = (end: GitRunEnd): GitActionOutcome | undefined =>
  end.ok || (end.reason !== 'confirm' && end.reason !== 'input-needed') ? end : undefined

/** Die Frage, wie der Mensch sie liest: „Nein“ gilt nur dem Veröffentlichen, wenn der Commit trotzdem entsteht. */
const shownAs = ({ question, instead }: GitConfirmNeeded): GitQuestion =>
  instead ? { ...question, body: `${question.body}\n${messages().gitSync.commitStays}` } : question

export function windowGitRuns(actions: GitActions) {
  const held = new Map<string, Held>()
  let disposed = false
  const keyOf = (page: number, requestId: number) => `${page}:${requestId}`

  /** Startet einen Teil des Auftrags; bis zu seinem Ende trifft ihn, was das Fenster schickt. */
  async function part(step: GitAction, request: WindowGitRequest, hold: Held, given: Given): Promise<GitRunEnd> {
    const { environment } = hold
    const { answers, made, approval } = given
    const { authorize, publishing, prompt, output } = request
    const { id, done } = actions.start(environment, step, {
      ...(answers.length > 0 && { confirmed: true, answers }),
      ...(made !== undefined && { made }),
      ...(authorize && { authorize }),
      approval,
      window: { current: () => holds(hold, request), prompt, ...(publishing && { publishing }) }
    })
    hold.id = id
    const following = actions.follow(environment, id, output)
    try {
      return await done
    } finally {
      following?.dispose()
      delete hold.id
    }
  }

  /** „Nein“ zum Veröffentlichen lässt den Commit, den derselbe Auftrag wollte, trotzdem entstehen. */
  async function declined(end: GitConfirmNeeded, request: WindowGitRequest, hold: Held, given: Given) {
    if (!end.instead || !holds(hold, request)) return end.declined
    const kept = settled(await part(end.instead, request, hold, given)) ?? end.declined
    return kept.ok ? { ok: false as const, reason: 'cancelled' as const, commitKept: true as const } : kept
  }

  async function asked(action: GitAction, request: WindowGitRequest, hold: Held): Promise<GitActionOutcome> {
    const given: Given = { answers: [], approval: {} }
    for (;;) {
      const end = await part(action, request, hold, given)
      if (!isConfirm(end)) return settled(end) ?? cancelled
      if (!(await request.confirm?.(shownAs(end)))) return declined(end, request, hold, given)
      given.answers.push(end.question)
      if (end.made !== undefined) given.made = end.made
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
