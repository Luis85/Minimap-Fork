/**
 * Der Rückweg aus dem Interaktionsgast über den Debugger (Auftrag 03,
 * `src/shared/interactions/guest-bridge.ts`): Abfangen der Dateiauswahl und
 * eine Bindung, die nur Text in den Hauptprozess gibt; das SDK steht in jeder
 * HTML-Datei des Pakets (`withGuestSdk`, gesetzt vom Schema). Ankommende
 * Nachrichten zählen nur aus dem Standardkontext des Hauptrahmens; Unterrahmen,
 * isolierte Welten und Kontexte eines alten Dokuments fallen weg. Was gilt,
 * geht als Vorschlag weiter, nie als Antwort. Hängt der Debugger ab, endet der
 * Rückweg mit ihm.
 */
import type { WebContents } from 'electron'
import { BRIDGE_BINDING, readGuestMessage, type GuestProposal } from '../../../shared/interactions/guest-bridge'
import { isRecord } from '../../../shared/util/as-object'

interface BridgeState {
  /** Der Hauptrahmen nach CDP; bis er bekannt ist, zählt keine Nachricht. */
  main: string | undefined
  /** Standardkontexte je Kennung mit ihrem Rahmen. */
  contexts: Map<number, string>
  deliver(proposal: GuestProposal): void
}

const states = new WeakMap<WebContents, BridgeState>()

const frameOf = (value: unknown): { id: string; parentId?: unknown } | undefined =>
  isRecord(value) && typeof value['id'] === 'string' ? { id: value['id'], parentId: value['parentId'] } : undefined

/** Ein Ereignis des Debuggers für den Rückweg; anderes bleibt unbeachtet. */
function observe(state: BridgeState, method: string, params: unknown): void {
  if (!isRecord(params)) return
  if (method === 'Page.frameNavigated') {
    const frame = frameOf(params['frame'])
    if (frame && frame.parentId === undefined) state.main = frame.id
  } else if (method === 'Runtime.executionContextCreated') {
    const context = params['context']
    const aux = isRecord(context) ? context['auxData'] : undefined
    if (isRecord(context) && typeof context['id'] === 'number' && isRecord(aux) && aux['isDefault'] === true)
      if (typeof aux['frameId'] === 'string') state.contexts.set(context['id'], aux['frameId'])
  } else if (method === 'Runtime.executionContextDestroyed') {
    if (typeof params['executionContextId'] === 'number') state.contexts.delete(params['executionContextId'])
  } else if (method === 'Runtime.executionContextsCleared') {
    state.contexts.clear()
  } else if (method === 'Runtime.bindingCalled' && params['name'] === BRIDGE_BINDING) {
    const context = typeof params['executionContextId'] === 'number' ? params['executionContextId'] : undefined
    if (state.main === undefined || context === undefined || state.contexts.get(context) !== state.main) return
    const proposal = readGuestMessage(params['payload'])
    if (proposal) state.deliver(proposal)
  }
}

/**
 * Setzt am eben angehängten Debugger Dateiauswahl und Bindung. `true`,
 * wenn jeder Schritt stand; sonst `false`, und der Gast gilt als nicht
 * abgeschottet. Ein neues Anhängen setzt alles neu.
 */
export async function installBridge(
  contents: WebContents,
  deliver: (proposal: GuestProposal) => void
): Promise<boolean> {
  const known = states.get(contents)
  const state: BridgeState = known ?? { main: undefined, contexts: new Map(), deliver }
  state.main = undefined
  state.contexts.clear()
  state.deliver = deliver
  const cdp = contents.debugger
  if (!known) {
    states.set(contents, state)
    cdp.on('message', (_event, method: string, params: unknown) => observe(state, method, params))
  }
  // Alle Befehle auf einmal: Vor dem ersten Laden hat der Gast keinen Renderer, CDP hält sie bis zum
  // ersten Dokument zurück (dessen erste Skripte laufen womöglich davor, darum puffert das SDK).
  const sent = [
    cdp.sendCommand('Page.enable'),
    cdp.sendCommand('Page.setInterceptFileChooserDialog', { enabled: true }),
    cdp.sendCommand('Runtime.addBinding', { name: BRIDGE_BINDING }),
    cdp.sendCommand('Page.getFrameTree'),
    cdp.sendCommand('Runtime.enable')
  ]
  try {
    const answers: unknown[] = await Promise.all(sent)
    const tree = answers[3]
    const main = frameOf(isRecord(tree) && isRecord(tree['frameTree']) ? tree['frameTree']['frame'] : undefined)
    // Ein Rahmen, der inzwischen navigierte, kam schon über `Page.frameNavigated`.
    if (!main) return false
    state.main ??= main.id
    return true
  } catch {
    return false
  }
}
