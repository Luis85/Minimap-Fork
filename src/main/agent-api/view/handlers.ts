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
import { MAX_VIEW_TEXT, type PhoneView, type ViewSnapshot } from '../../../shared/agent-api/view'
import { phoneText, viewText, type ViewWords } from '../../../shared/agent-api/view-text'
import type { viewShow, viewWindows } from '../../../shared/agent-api/operations/see-what-the-human-sees'
import { messages } from '../../../shared/i18n/current'
import type { AbsolutePath } from '../../../shared/brands'
import type { WindowCapture } from '../../ports/window-capture'
import type { KnowsDataFolder } from '../../ports/data-folder'
import type { ShownFilesQuestions, ViewState, Views } from '../../view'
import { callerScope, type OperationHandler } from '../gate'
import { captureHandler, windowScope } from './capture'
import type { PhoneViews } from './phone-views'
import { privateFiles, type BoardRootOf } from './private-files'

export interface ViewHandlerParts {
  views: Pick<Views, 'snapshotOf' | 'windowsOf' | 'windowFor' | 'pageOf'>
  /** Was die gekoppelten Handys zeigen (remote-control/252). */
  phones?: Pick<PhoneViews, 'phonesFor'> | undefined
  /** Die Aufnahme des Fensters für den Blick (`view.capture`, agenten-zugriff/09). */
  capture: WindowCapture
  /** Die Dateien der Umgebung; hier zählt nur, was sie vom Datenordner wissen. */
  files?: KnowsDataFolder | undefined
  /** Fragt das Fenster vor und nach der Aufnahme nach privaten Flächen und Dateien. Ohne Antwort gibt es kein Bild. */
  shownFiles?: Pick<ShownFilesQuestions, 'watchShown'> | undefined
  /**
   * Der Ordner des Boards, wie das Fenster ihn zeigt, also nicht über die Sicht des Aufrufers: Die Ansicht nennt ein
   * Feature ohne ihn. Ohne die Angabe nennt sie mit einem Datenordner kein Feature.
   */
  boardRoot?: BoardRootOf | undefined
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

/** Dazu, was Handys zeigen. Zuerst steht, wo zuletzt etwas geschah. */
function withPhones(value: ViewSnapshot, phones: PhoneView[], words: ViewWords): ViewSnapshot {
  const [first] = phones
  if (!first) return value
  const latest = first.since > value.observedAt ? 'phone' : 'window'
  const lines = phones.map((phone) => phoneText(phone, words))
  const text = (latest === 'phone' ? [...lines, value.text] : [value.text, ...lines]).join('\n\n')
  return {
    ...value,
    phones,
    latest,
    // Das Fenster hat den Fokus, und das Handy ist zu sehen.
    ...(value.visibility === 'shown' && { ambiguous: true as const }),
    text: text.slice(0, MAX_VIEW_TEXT)
  }
}

export function viewHandlers({
  views,
  phones,
  capture,
  files,
  shownFiles,
  boardRoot,
  words = appWords,
  now = () => new Date()
}: ViewHandlerParts) {
  // Lässt er sich nicht lesen, nennt die Ansicht kein Feature.
  const boardRootOf: BoardRootOf = async (environment) => boardRoot?.(environment).catch(() => undefined)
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
      const window = await snapshotOf(state, hiddenFor(caller), words())
      // Wer ein Fenster nennt, meint nur dieses.
      const others = input.window === undefined ? await phones?.phonesFor(caller.environment) : undefined
      const value = withPhones(window, others ?? [], words())
      return { ok: true, value, text: value.text }
    }
  }

  const glance = captureHandler({
    views,
    capture,
    stateFor,
    snapshotOf: (state, caller) => snapshotOf(state, hiddenFor(caller), words()),
    ...((files?.dataFolder || shownFiles) && { hiddenFor, shownFiles }),
    now
  })

  return { 'view.windows': windows, 'view.show': show, 'view.capture': glance } as const
}
