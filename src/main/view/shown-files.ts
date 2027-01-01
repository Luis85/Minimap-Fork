/**
 * Fragt ein Fenster, welche Dateien es gerade zeigt (agenten-zugriff/65): vor und nach einer Aufnahme für einen Agenten.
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
  next(last: boolean): Promise<ShownFilesAnswer | undefined>
}

export function createShownFiles({ registry, scopeOf }: { registry: Pick<WindowRegistry, 'pages'>; scopeOf: ScopeOf }) {
  const questions = windowQuestions<ShownFilesAnswer | undefined>(undefined)
  let captures = 0
  return {
    /** Eine Aufnahme des Fensters `windowId` beginnt. */
    watchShown(windowId: string): ShownFilesWatch {
      const capture = ++captures
      return {
        async next(last) {
          const page = registry.pages().find(({ id }) => id === windowId)
          if (!page || !readyToAsk(page)) return undefined
          return questions.ask(
            page,
            scopeOf,
            (requestId) => publish(page, contract.askShownFiles, { requestId, capture, last }),
            async () => undefined,
            ANSWER_MS
          )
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
