/**
 * Fragt ein Fenster, welche Dateien es gerade zeigt (agenten-zugriff/65): vor und nach jeder Aufnahme.
 * Der gemeldete Stand (`views.ts`) kommt bis zu 250 ms später und kennt Explorer und Suche nicht; darum die Frage. Ohne
 * Antwort `undefined`: Dann gibt es kein Bild.
 */
import type { ShownFilesAnswer } from '../../shared/agent-api/view'
import { view as contract } from '../../shared/contract/view'
import type { WindowConnection } from '../ports/connection'
import type { WindowRegistry } from '../ports/window-registry'
import type { ScopeOf } from '../page/connection-scope'
import { publish } from '../page/publish'
import { readyToAsk, windowQuestions } from '../page/window-question'

/** Die Seite antwortet selbst; länger wartet eine Aufnahme nicht. */
const ANSWER_MS = 2_000

/** Beide Fragen einer Aufnahme: `next()` erst davor, dann danach. */
interface ShownFilesWatch {
  /** Es ist noch dieselbe Verbindung der Seite in derselben Umgebung. */
  current(pageId: number, environment: string): boolean
  next(last: boolean): Promise<ShownFilesAnswer | undefined>
}

export function createShownFiles({
  registry,
  scopeOf
}: {
  registry: Pick<WindowRegistry, 'pages' | 'environmentOf'>
  scopeOf: ScopeOf
}) {
  const questions = windowQuestions<ShownFilesAnswer | undefined>(undefined)
  let captures = 0
  return {
    /** Eine Aufnahme des Fensters `windowId` beginnt. */
    watchShown(windowId: string): ShownFilesWatch {
      const capture = ++captures
      const find = () => registry.pages().find(({ id }) => id === windowId)
      const first = find()
      const pageId = first?.pageId
      const environment = first && registry.environmentOf(first)?.path
      // Beim Neuladen bleiben die Kennungen gleich. Der Bereich endet aber auch zwischen den beiden Fragen.
      const scope = first && readyToAsk(first) ? scopeOf(first) : undefined
      function ready() {
        if (!scope?.alive || !environment) return undefined
        const page = find()
        if (!page || page.pageId !== pageId || !readyToAsk(page)) return undefined
        return scopeOf(page) === scope && registry.environmentOf(page)?.path === environment ? page : undefined
      }
      return {
        current: (id, root) => id === pageId && root === environment && !!ready(),
        async next(last) {
          const page = ready()
          if (!page) return undefined
          const answer = await questions.ask(
            page,
            scopeOf,
            (requestId) => publish(page, contract.askShownFiles, { requestId, capture, last }),
            async () => undefined,
            ANSWER_MS
          )
          return ready() ? answer : undefined
        }
      }
    },
    /** Die Antwort eines Fensters; nur das gefragte zählt. */
    answered: (
      page: Pick<WindowConnection, 'id'>,
      { requestId, shown }: { requestId: number; shown: ShownFilesAnswer }
    ) => questions.answer(requestId, shown, page)
  }
}

export type ShownFilesQuestions = ReturnType<typeof createShownFiles>
