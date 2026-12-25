/**
 * Der Handler von `view.capture` (agenten-zugriff/09): der Blick auf das gemeinte Fenster, wie `view.show` es findet
 * (`stateFor`), mit demselben Ziel für das Tor (Umgebung des Fensters, „Seite mitsenden“). Erst nach dem Zugriff:
 *
 * 1. Fenster im Tray oder minimiert: `window-hidden`, ohne den Port zu fragen (Spike 03: im Tray hängt die Aufnahme).
 *    Unter macOS mit Cmd+H ausgeblendet ist es `unfocused`; dann antwortet der Port dasselbe, ohne aufzunehmen.
 * 2. Rohe Aufnahme über den Port (`WindowCapture`), dann rein die Gäste des Studios dazusetzen und auf die längste
 *    Kante 1568 px verkleinern (`shared/agent-api/glance.ts`). Fehlt ein Gast, nennt der Wert `partial: ['studio']`.
 *    Zeigt das Fenster davor, danach oder dazwischen etwas aus Minimaps Datenordner, gibt es kein Bild:
 *    `private-files-shown` (agenten-zugriff/65). Dafür antwortet die Seite selbst, auch für Explorer und Suche.
 * 3. PNG, im Wert nur Format und Maße, die Bytes als Bild daneben (`imageAnswer`).
 *
 * Denselben Blick hängt der Nutzer im Composer an (agenten-zugriff/11, `ownWindowGlance`): auf das eigene Fenster,
 * ohne Tor, weil der Mensch ihn selbst anhängt, mit denselben Schritten 1 bis 3.
 *
 * Das Bild bleibt nur im Speicher dieses Aufrufs: Nichts hier schreibt auf die Platte, und der Verlauf der Aufrufe am
 * Endpunkt (`McpCallEntry`) kennt nur Werkzeug, Zeit, Dauer und Ergebnis.
 */
import { composeGuests, fitLongEdge, GLANCE_LONG_EDGE, type Glance } from '../../../shared/agent-api/glance'
import type { viewCapture } from '../../../shared/agent-api/operations/see-what-the-human-sees'
import type { ViewSnapshot } from '../../../shared/agent-api/view'
import type { Caller } from '../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../shared/brands'
import type { Refused } from '../../../shared/file-problem'
import type { WindowCapture, WindowCaptureReason, WindowShot } from '../../ports/window-capture'
import type { ShownFilesQuestions, ViewState, Views } from '../../view'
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
export function windowScope(stateFor: StateFor) {
  return async ({
    caller,
    input
  }: {
    caller: Caller
    input: { window?: string | undefined }
  }): Promise<{ environment: AbsolutePath; pageIncluded: boolean } | { reason: 'no-window' | 'outside-scope' }> => {
    const state = stateFor(caller.environment, input.window)
    if ('reason' in state) return state
    return { environment: state.environment, pageIncluded: state.included }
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

/** Schritte 1 bis 3 für ein Fenster mit Stand: verborgen, Aufnahme, Gäste, Verkleinerung, PNG. */
async function glanceOf(views: Pick<Views, 'pageOf'>, capture: WindowCapture, state: ViewState) {
  if (state.visibility === 'tray' || state.visibility === 'minimized') return { reason: 'window-hidden' as const }
  const pageId = views.pageOf(state.window.windowId)
  if (pageId === undefined) return { reason: 'no-window' as const }
  const shot = await capture.shoot(pageId)
  if ('reason' in shot) return shot
  return glanceImage(capture, shot)
}

/** Warum es keinen Blick auf das eigene Fenster gibt: eine geschlossene Menge, keine freie Zeile. */
export type OwnGlanceReason = WindowCaptureReason | 'no-window' | 'window-hidden' | 'reply-too-large'

/** Der Blick auf das eigene Fenster als `data:`-URL, oder der Grund. */
export type OwnGlance = (windowId: string) => Promise<{ value: string } | Refused<OwnGlanceReason>>

/**
 * Der Blick auf das eigene Fenster für den Composer (agenten-zugriff/11): das PNG als `data:`-URL, wie ein
 * angehängtes Bild, oder der Grund. `windowId` ist die Kennung der Verbindung des Fensters.
 *
 * Ohne Tor und ohne „Seite mitsenden“: Den Blick hängt der Nutzer selbst an (Verweis „Bild“ im Composer), kein
 * Agent ruft ihn ab. Der Schalter regelt, was eigene Agenten über die Agenten-API lesen, nicht, was der Nutzer sendet.
 */
export function ownWindowGlance({
  views,
  capture
}: {
  views: Pick<Views, 'pageOf' | 'snapshotOf'>
  capture: WindowCapture
}): OwnGlance {
  return async (windowId) => {
    const state = views.snapshotOf(windowId)
    if (!state) return { reason: 'no-window' as const }
    const image = await glanceOf(views, capture, state)
    if ('reason' in image) return image
    const [first] = image.images
    if (!first) return { reason: 'capture-failed' as const }
    return { value: `data:${first.mimeType};base64,${first.data}` }
  }
}

const privateShown = { reason: 'private-files-shown' } as const

export function captureHandler({ views, capture, stateFor, snapshotOf, hiddenFor, shownFiles, now }: CaptureParts) {
  /** Prüft das Fenster vor und nach der Aufnahme `take`; dazwischen merkt es sich selbst, was zu sehen war. */
  async function guarded<T extends object>(caller: Caller, state: ViewState, take: () => Promise<T>) {
    const hidden = hiddenFor?.(caller)
    if (!hidden) return take()
    const { environment } = state
    if (await hidden.inView(state)) return privateShown
    const watch = shownFiles?.watchShown(state.window.windowId)
    async function clean(last: boolean) {
      const shown = await watch?.next(last)
      if (!shown) return { reason: 'capture-failed' } as const
      return (await hidden?.inWindow(environment, shown)) ? privateShown : undefined
    }
    const before = await clean(false)
    if (before) return before
    const taken = await take()
    return 'reason' in taken ? taken : ((await clean(true)) ?? taken)
  }

  const handler: OperationHandler<typeof viewCapture> = {
    scope: windowScope(stateFor),
    async run({ caller, input }) {
      const state = stateFor(caller.environment, input.window)
      if ('reason' in state) return state
      const capturedAt = now().toISOString()
      const hiddenWindow = state.visibility === 'tray' || state.visibility === 'minimized'
      const take = () => glanceOf(views, capture, state)
      const image = hiddenWindow ? await take() : await guarded(caller, state, take)
      if ('reason' in image) return image
      const snapshot = await snapshotOf(state, caller)
      const value: Glance = {
        ...snapshot,
        capturedAt,
        image: image.info,
        ...(image.missing && { partial: ['studio'] })
      }
      return { ok: true, value, text: snapshot.text, images: image.images }
    }
  }
  return handler
}
