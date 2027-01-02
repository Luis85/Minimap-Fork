/**
 * Der Handler von `view.capture` (agenten-zugriff/09): der Blick auf das gemeinte Fenster, wie `view.show` es findet
 * (`stateFor`), mit demselben Ziel für das Tor (Umgebung des Fensters, „Seite mitsenden“). Erst nach dem Zugriff:
 *
 * 1. Fenster im Tray oder minimiert: `window-hidden`, ohne den Port zu fragen (Spike 03: im Tray hängt die Aufnahme).
 *    Unter macOS mit Cmd+H ausgeblendet ist es `unfocused`; dann antwortet der Port dasselbe, ohne aufzunehmen.
 * 2. Rohe Aufnahme über den Port (`WindowCapture`), dann rein die Gäste des Studios dazusetzen und auf die längste
 *    Kante 1568 px verkleinern (`shared/agent-api/glance.ts`). Fehlt ein Gast, nennt der Wert `partial: ['studio']`.
 *    Eine private Fläche (Feedback, release/08) sperrt das Bild für alle, auch für den Composer. Zeigt das Fenster
 *    davor, danach oder dazwischen etwas aus Minimaps Datenordner, gibt es für Agenten ebenfalls kein Bild:
 *    `private-files-shown` (agenten-zugriff/65). Dafür antwortet die Seite selbst, auch für Explorer und Suche.
 * 3. PNG, im Wert nur Format und Maße, die Bytes als Bild daneben (`imageAnswer`).
 *
 * Denselben Blick hängt der Nutzer im Composer an (agenten-zugriff/11): Das Fenster ruft diese Operation für sich
 * selbst (`windowGlance` in `src/main/ipc/routes/agent-operations.ts`).
 *
 * Das Bild bleibt nur im Speicher dieses Aufrufs: Nichts hier schreibt auf die Platte, und der Verlauf der Aufrufe am
 * Endpunkt (`McpCallEntry`) kennt nur Werkzeug, Zeit, Dauer und Ergebnis.
 */
import { isDeepStrictEqual } from 'node:util'
import { composeGuests, fitLongEdge, GLANCE_LONG_EDGE, type Glance } from '../../../shared/agent-api/glance'
import type { viewCapture } from '../../../shared/agent-api/operations/see-what-the-human-sees'
import type { ViewSnapshot, ViewSubject } from '../../../shared/agent-api/view'
import { isOwner, type Caller, type CallerInEnvironment } from '../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../shared/brands'
import { untilAborted } from '../../../shared/util/until-aborted'
import type { WindowCapture, WindowShot } from '../../ports/window-capture'
import type { ShownFilesQuestions, ViewState, Views } from '../../view'
import type { AccessScope } from '../denied'
import type { OperationHandler } from '../gate'
import { imageAnswer } from '../images'
import type { privateFiles } from './private-files'

interface CaptureParts {
  views: Pick<Views, 'pageOf'>
  capture: WindowCapture
  /** Der Stand des gemeinten Fensters, wie `view.show` ihn liest. */
  stateFor(
    environment: AbsolutePath,
    windowId: string | undefined
  ): ViewState | { reason: 'no-window' | 'outside-scope' }
  snapshotOf(state: ViewState, caller: Caller): Promise<ViewSnapshot>
  /** Was aus Minimaps Datenordner im Bild wäre (agenten-zugriff/65); ohne gibt es keinen. */
  hiddenFor?: ((caller: Caller) => ReturnType<typeof privateFiles>) | undefined
  shownFiles?: Pick<ShownFilesQuestions, 'watchShown'> | undefined
  now: () => Date
}

type StateFor = CaptureParts['stateFor']

/** Das Ziel für das Tor: die Umgebung des gemeinten Fensters und sein Schalter „Seite mitsenden“ (`view.show` wie hier). */
export function windowScope(stateFor: StateFor, remember?: (scope: AccessScope, state: ViewState) => void) {
  return async ({
    caller,
    input
  }: {
    caller: CallerInEnvironment
    input: { window?: string | undefined }
  }): Promise<AccessScope | { reason: 'no-window' | 'outside-scope' }> => {
    const state = stateFor(caller.environment, input.window)
    if ('reason' in state) return state
    const scope = { environment: state.environment, pageIncluded: state.included }
    remember?.(scope, state)
    return scope
  }
}

/** Gäste dazu, verkleinert, als PNG; die Maße aus dem Kopf des PNG. */
async function glanceImage(capture: WindowCapture, shot: WindowShot) {
  const { missing } = composeGuests(shot.window, shot.guests, shot.scale)
  const encoded = await capture.encodePng(shot.window, fitLongEdge(shot.window))
  if ('reason' in encoded) return encoded
  // Verkleinerte der Adapter nicht wie verlangt, geht kein zu großes Bild hinaus.
  if (Math.max(encoded.size.width, encoded.size.height) > GLANCE_LONG_EDGE) return { reason: 'capture-failed' as const }
  const image = imageAnswer(encoded.png, encoded.size)
  return 'reason' in image ? image : { ...image, missing }
}

const privateShown = { reason: 'private-files-shown' } as const
const failed = { reason: 'capture-failed' } as const

interface Target {
  state: ViewState
  pageId: number | undefined
  watch: ReturnType<ShownFilesQuestions['watchShown']> | undefined
}

function hiddenWindow(state: ViewState) {
  return state.visibility === 'tray' || state.visibility === 'minimized'
}

/** Was auf der Fläche steht, ohne das, was sich darauf laufend ändert: Cursor, Auswahl, Zähler, Status und Titel. */
function placeOf(subject: ViewSubject) {
  switch (subject.kind) {
    case 'grid':
      return { kind: subject.kind }
    case 'file':
      return { kind: subject.kind, entry: subject.entry }
    case 'session':
      return { kind: subject.kind, sessionId: subject.sessionId }
    case 'shell':
      return { kind: subject.kind, terminalId: subject.terminalId }
    case 'board':
    case 'diff':
    case 'features':
    case 'page':
    case 'review':
    case 'run':
    case 'worktree':
      return subject
  }
}

/** Dasselbe Fenster zeigt noch dieselben Flächen. Die Zeit der Meldung und Änderungen auf einer Fläche zählen nicht. */
function sameView(state: ViewState, current: ReturnType<StateFor>): boolean {
  if ('reason' in current) return false
  const places = ({ observedAt: _observedAt, subject, panes, ...rest }: ViewState) => ({
    ...rest,
    subject: placeOf(subject),
    panes: panes?.map(placeOf)
  })
  return isDeepStrictEqual(places(state), places(current))
}

export function captureHandler({ views, capture, stateFor, snapshotOf, hiddenFor, shownFiles, now }: CaptureParts) {
  // Das Tor reicht dasselbe Ziel an run. Der Fensterstand bleibt beim Handler, auch bei parallelen Aufrufen.
  const targets = new WeakMap<AccessScope, Target>()
  const handler: OperationHandler<typeof viewCapture> = {
    scope: windowScope(stateFor, (scope, state) => {
      const id = state.window.windowId
      // Hier nur die Verbindung festhalten. Erst nach der Zugriffsprüfung fragen.
      targets.set(scope, {
        state,
        pageId: views.pageOf(id),
        watch: hiddenWindow(state) ? undefined : shownFiles?.watchShown(id)
      })
    }),
    async run({ caller, input, scope, signal }) {
      const target = targets.get(scope)
      targets.delete(scope)
      if (!target || signal.aborted) return failed
      const { state, pageId, watch } = target
      if (hiddenWindow(state)) return { reason: 'window-hidden' }
      if (pageId === undefined) return { reason: 'no-window' }
      if (!watch) return failed

      const { environment } = state
      const current = () =>
        !signal.aborted &&
        watch.current(pageId, environment) &&
        views.pageOf(state.window.windowId) === pageId &&
        sameView(state, stateFor(caller.environment, input.window))

      // Nur die Prüfung des Datenordners entfällt für den Nutzer am eigenen Fenster (agenten-zugriff/43).
      const hidden = isOwner(caller) ? undefined : hiddenFor?.(caller)
      const clean = async (last: boolean) => {
        if (!current()) return failed
        const shown = await watch.next(last)
        if (!shown || shown.environment !== environment || !current()) return failed
        return (await hidden?.inWindow(environment, shown)) ? privateShown : undefined
      }
      const take = async () => {
        if (!current()) return failed
        if (await hidden?.inView(state)) return privateShown
        const before = await clean(false)
        if (before) return before
        if (!current()) return failed
        const capturedAt = now().toISOString()
        const shot = await capture.shoot(pageId)
        if ('reason' in shot) return shot
        if (!current()) return failed
        const image = await glanceImage(capture, shot)
        if ('reason' in image) return image
        if (!current()) return failed
        const snapshot = await snapshotOf(state, caller)
        const after = await clean(true)
        if (after) return after
        if (!current()) return failed
        const value: Glance = {
          ...snapshot,
          capturedAt,
          image: image.info,
          ...(image.missing && { partial: ['studio'] })
        }
        return { ok: true as const, value, text: snapshot.text, images: image.images }
      }
      return untilAborted(take(), signal, failed)
    }
  }
  return handler
}
