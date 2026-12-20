/**
 * Die Handler von Anwendungsfall 1 (agenten-zugriff/08): `view.windows` und `view.show` lesen den Stand je Fenster aus
 * dem Hauptprozess (`src/main/view`, Ticket 05). Welches Fenster gemeint ist, sagt `windowFor` (Q11, E6): genannt,
 * sonst das zuletzt fokussierte der Umgebung des Aufrufers; ein Fenster einer anderen Umgebung ist `outside-scope`.
 * Das Ziel trägt den Schalter „Seite mitsenden“ dieses Fensters (Q2), das Tor prüft damit den Zugriff.
 *
 * Der Text ist dieselbe Fassung wie das Zitat im Composer (`viewText`), in der Sprache der App.
 */
import type { ViewSnapshot } from '../../../shared/agent-api/view'
import { viewText, type ViewWords } from '../../../shared/agent-api/view-text'
import type { viewShow, viewWindows } from '../../../shared/agent-api/operations/see-what-the-human-sees'
import { messages } from '../../../shared/i18n/current'
import type { AbsolutePath } from '../../../shared/brands'
import type { ViewState, Views } from '../../view'
import { callerScope, type OperationHandler } from '../gate'

export interface ViewHandlerParts {
  views: Pick<Views, 'snapshotOf' | 'windowsOf' | 'windowFor'>
  /** Die Wörter des Textes; ohne Angabe die der App, bei jedem Aufruf neu (die Sprache kann wechseln). */
  words?: () => ViewWords
}

const appWords = (): ViewWords => ({ page: messages().sidebar.pageContext, status: messages().status })

/** Die Ansicht als Antwort von `view.show`: der Stand ohne den Schalter, dazu der Text. */
export function snapshotOf(state: ViewState, words: ViewWords): ViewSnapshot {
  const { included: _included, ...view } = state
  return { ...view, text: viewText(state.subject, state.panes ?? [], words) }
}

export function viewHandlers({ views, words = appWords }: ViewHandlerParts) {
  /** Der Stand des gemeinten Fensters, oder warum es keins gibt. */
  function stateFor(environment: AbsolutePath, windowId: string | undefined) {
    const which = views.windowFor(environment, windowId)
    if ('reason' in which) return which
    return views.snapshotOf(which.window.windowId) ?? { reason: 'no-window' as const }
  }

  const windows: OperationHandler<typeof viewWindows> = {
    scope: callerScope,
    run: async ({ caller }) => ({
      ok: true,
      value: {
        windows: views
          .windowsOf(caller.environment)
          .map(({ window, visibility, observedAt }) => ({ window, visibility, observedAt }))
      }
    })
  }

  const show: OperationHandler<typeof viewShow> = {
    async scope({ caller, input }) {
      const state = stateFor(caller.environment, input.window)
      if ('reason' in state) return state
      return { environment: state.environment, pageIncluded: state.included }
    },
    async run({ caller, input }) {
      const state = stateFor(caller.environment, input.window)
      if ('reason' in state) return state
      const value = snapshotOf(state, words())
      return { ok: true, value, text: value.text }
    }
  }

  return { 'view.windows': windows, 'view.show': show } as const
}
