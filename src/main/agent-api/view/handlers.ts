/**
 * Die Handler von Anwendungsfall 1 (agenten-zugriff/08): `view.windows` und `view.show` lesen den Stand je Fenster aus
 * dem Hauptprozess (`src/main/view`, Ticket 05). Welches Fenster gemeint ist, sagt `windowFor` (Q11, E6): genannt,
 * sonst das zuletzt fokussierte der Umgebung des Aufrufers; ein Fenster einer anderen Umgebung ist `outside-scope`.
 * Das Ziel trägt den Schalter „Seite mitsenden“ dieses Fensters (Q2), das Tor prüft damit den Zugriff.
 *
 * Eine Fläche mit etwas aus Minimaps Datenordner nennt nur ihre Art (`./private-files.ts`, agenten-zugriff/65).
 *
 * Der Text ist dieselbe Fassung wie das Zitat im Composer (`viewText`), in der Sprache der App.
 */
import type { Caller } from '../../../shared/agent-api/caller'
import type { ViewSnapshot } from '../../../shared/agent-api/view'
import { viewText, type ViewWords } from '../../../shared/agent-api/view-text'
import type { viewShow, viewWindows } from '../../../shared/agent-api/operations/see-what-the-human-sees'
import { messages } from '../../../shared/i18n/current'
import type { AbsolutePath } from '../../../shared/brands'
import type { AgentBoard } from '../../ports/board-tickets'
import type { WindowCapture } from '../../ports/window-capture'
import type { KnowsDataFolder } from '../../ports/data-folder'
import type { ShownFilesQuestions, ViewState, Views } from '../../view'
import { callerScope, type OperationHandler } from '../gate'
import { captureHandler, windowScope } from './capture'
import { privateFiles, type BoardRootOf } from './private-files'

export interface ViewHandlerParts {
  views: Pick<Views, 'snapshotOf' | 'windowsOf' | 'windowFor' | 'pageOf'>
  /** Die Aufnahme des Fensters für den Blick (`view.capture`, agenten-zugriff/09). */
  capture: WindowCapture
  /** Die Dateien der Umgebung; hier zählt nur, was sie vom Datenordner wissen. */
  files?: KnowsDataFolder | undefined
  /** Fragt das Fenster, welche Dateien es zeigt; ohne gibt es mit einem Datenordner kein Bild. */
  shownFiles?: Pick<ShownFilesQuestions, 'watchShown'> | undefined
  /** Das Board; hier zählt nur, in welchem Ordner es liegt: Die Ansicht nennt ein Feature ohne ihn. */
  board: AgentBoard
  /** Die Wörter des Textes; ohne Angabe die der App, bei jedem Aufruf neu (die Sprache kann wechseln). */
  words?: () => ViewWords
  /** Die Uhr für die Zeit der Aufnahme; nur Tests geben eine andere. */
  now?: () => Date
}

const appWords = (): ViewWords => ({ page: messages().sidebar.pageContext, status: messages().status })

/** Die Ansicht als Antwort von `view.show`: der Stand ohne den Schalter, dazu der Text. */
async function snapshotOf(
  state: ViewState,
  hidden: ReturnType<typeof privateFiles>,
  words: ViewWords
): Promise<ViewSnapshot> {
  const { included: _included, panes: reported, ...view } = state
  const { subject, panes } = await hidden.subjects(state)
  return { ...view, subject, ...(reported && { panes }), text: viewText(subject, panes, words) }
}

export function viewHandlers({
  views,
  capture,
  files,
  shownFiles,
  board,
  words = appWords,
  now = () => new Date()
}: ViewHandlerParts) {
  // Der Ordner, den das Fenster zeigt, also wie der Besitzer ihn liest: Für den Aufrufer kann die Datei dazu gesperrt sein.
  const boardRootOf: BoardRootOf = (environment) =>
    board({ kind: 'owner' })
      .config(environment)
      .then(
        ({ root }) => root,
        () => undefined
      )
  const hiddenFor = (caller: Caller) => privateFiles(files?.dataFolder, caller, boardRootOf)

  /** Der Stand des gemeinten Fensters, oder warum es keins gibt. */
  function stateFor(environment: AbsolutePath, windowId: string | undefined) {
    const which = views.windowFor(environment, windowId)
    if ('reason' in which) return which
    return views.snapshotOf(which.window.windowId) ?? { reason: 'no-window' as const }
  }

  // „Seite mitsenden“ gilt für eigene Agenten (ADR 0034): Ein Fenster, dessen Seite nicht mitgeht, nennt ihnen
  // `view.windows` nicht. Fremde Clients mit erteiltem Zugriff und der Nutzer am Fenster
  // (`owner`) sehen es weiter, wie bei `view.show`.
  const windows: OperationHandler<typeof viewWindows> = {
    scope: callerScope,
    run: async ({ caller }) => ({
      ok: true,
      value: {
        windows: views
          .windowsOf(caller.environment)
          .filter(({ included }) => caller.kind !== 'minimap-agent' || included)
          .map(({ window, visibility, observedAt }) => ({ window, visibility, observedAt }))
      }
    })
  }

  const show: OperationHandler<typeof viewShow> = {
    scope: windowScope(stateFor),
    async run({ caller, input }) {
      const state = stateFor(caller.environment, input.window)
      if ('reason' in state) return state
      const value = await snapshotOf(state, hiddenFor(caller), words())
      return { ok: true, value, text: value.text }
    }
  }

  const glance = captureHandler({
    views,
    capture,
    stateFor,
    snapshotOf: (state, caller) => snapshotOf(state, hiddenFor(caller), words()),
    ...(files?.dataFolder && { hiddenFor, shownFiles }),
    now
  })

  return { 'view.windows': windows, 'view.show': show, 'view.capture': glance } as const
}
