/**
 * Der Kern ohne Fenster (agenten-zugriff/31, 32): `minimap serve` startet das Programm der App mit `serve`, und
 * hier entsteht derselbe Zusammenbau wie mit Fenster, nur ohne Startfenster und Tray. Er nimmt dieselbe
 * Einzelinstanz, öffnet die lokale Tür und meldet der CLI Zeile für Zeile, was geschieht (`core-events.ts`).
 *
 * „Bereit“ ist er erst, wenn die Tür offen und der Start durch ist: Die Tür geht vorher auf, die Dienste hinter manchen
 * Operationen entstehen aber erst mit den Routen. Bleibt die Tür zu, nennt er den Grund und endet.
 *
 * Beenden: die Zeile `stop`, SIGINT oder SIGTERM, immer über den einen Ablauf (`quit-flow.ts`), nie mit `shell.exit`;
 * sonst bliebe die Datei der Tür liegen. Läuft noch etwas, endet er nicht und meldet `busy`: Eine Rückfrage als Dialog
 * sähe ohne Fenster niemand. Endet die Eingabe, ist die CLI samt Terminal fort (E256); dann endet er, sobald nichts
 * mehr läuft. Was Strg+C und ein geschlossenes Terminal bei laufender Session tun, regelt agenten-zugriff/33.
 */
import type { AgentDoorState } from '../../shared/agent-api/door-state'
import { CORE_STOP_LINE, coreEventLine } from '../../shared/agent-api/core-events'
import type { AppIpcEvent } from '../ipc/sender'
import type { AppShell } from '../ports/app-shell'
import type { CoreChannel } from '../ports/core-channel'
import type { Disposable } from '../ports/disposable'
import type { AppParts } from './app-parts'
import { compose } from './compose'
import type { RunningCore } from './serve-run'

/** So oft sieht der Kern ohne CLI nach, ob noch etwas läuft. */
const END_AGAIN_MS = 1_000

export function serveCore(parts: AppParts, shell: AppShell<AppIpcEvent>, channel: CoreChannel): Disposable {
  let door: AgentDoorState = { state: 'opening' }
  let core: RunningCore | undefined
  /** `once`: ein Versuch, sonst `busy`. `until-done`: Niemand hört mehr zu; endet, sobald nichts mehr läuft. */
  let wanted: 'once' | 'until-done' | undefined
  let announced = false

  /** Erst nach dem Start: Endete er, während die Tür noch öffnet, bliebe ihre Datei liegen. */
  function settle(): void {
    if (!core || door.state === 'opening') return
    if (!announced) {
      announced = true
      if (door.state === 'closed') wanted = 'until-done'
      channel.say(
        coreEventLine(
          door.state === 'closed'
            ? { event: 'closed', reason: door.reason }
            : { event: 'ready', server: core.serverOn ? 'on' : 'off' }
        )
      )
    }
    if (!wanted) return
    const again = wanted === 'until-done'
    // Ein Versuch ist damit getan; hält Electron das Beenden noch auf, zählt ein weiteres Strg+C neu.
    if (!again) wanted = undefined
    if (core.stop()) return
    if (again) setTimeout(settle, END_AGAIN_MS)
    else channel.say(coreEventLine({ event: 'busy' }))
  }
  const stop = (): void => {
    if (wanted) return
    wanted = 'once'
    settle()
  }

  channel.onLine((line) => line === CORE_STOP_LINE && stop())
  channel.onEnd(() => {
    if (wanted === 'until-done') return
    wanted = 'until-done'
    settle()
  })
  channel.onSignal(stop)
  return compose(parts, shell, {
    doorChanged(state) {
      door = state
      settle()
    },
    ready(running) {
      core = running
      settle()
    }
  })
}
