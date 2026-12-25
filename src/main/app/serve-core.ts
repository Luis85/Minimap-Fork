/**
 * Der Kern ohne Fenster (agenten-zugriff/31, 32): `minimap serve` startet das Programm der App mit `serve`, und
 * hier entsteht derselbe Zusammenbau wie mit Fenster, nur ohne Startfenster und Tray. Er nimmt dieselbe
 * Einzelinstanz, öffnet die lokale Tür und meldet der CLI Zeile für Zeile, was geschieht (`core-events.ts`).
 *
 * „Bereit“ ist er erst, wenn die Tür offen und der Start durch ist: Die Tür geht vorher auf, die Dienste hinter manchen
 * Operationen entstehen aber erst mit den Routen. Bleibt die Tür zu, nennt er den Grund und endet.
 *
 * Beenden: die Zeile `stop`, SIGINT oder SIGTERM, immer über den einen Ablauf (`quit-flow.ts`), nie mit `shell.exit`;
 * sonst bliebe die Datei der Tür liegen. Läuft noch etwas, endet er nicht und meldet `busy`, solange die CLI da ist.
 * Endet die Eingabe (die CLI ist samt Terminal fort) oder kommt SIGHUP, endet er, sobald ihn nichts mehr hält (E263).
 *
 * Signale meldet er erst an, wenn Electron bereit ist, denn dessen eigene Handler verdrängten sie. Davor beendet ein
 * Signal den Prozess, solange Electron noch keine Handler hat und die Tür noch keine Datei; danach meldet Electron
 * `before-quit`. Dieses fremde Beenden kommt über `quitAsked` herein, auch später noch, etwa beim Abmelden. Öffnet die
 * Tür noch oder läuft etwas, gilt es wie ein Signal, statt durchzugehen oder niemanden zu fragen.
 *
 * Was das zweite Strg+C tut und was den Kern hält, sagt agenten-zugriff/33.
 */
import type { AgentDoorState } from '../../shared/agent-api/door-state'
import { CORE_STOP_LINE, coreEventLine, type CoreEvent } from '../../shared/agent-api/core-events'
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
  /** Jemand bat um das Ende: ein Versuch, sonst `busy`. */
  let asked = false
  /** Niemand hält den Kern mehr offen: Er endet, sobald nichts mehr läuft. */
  let leaving = false
  /** Die CLI ist fort und hört nichts mehr. */
  let alone = false
  let announced = false
  let again: ReturnType<typeof setTimeout> | undefined

  const starting = (): boolean => !core || door.state === 'opening'
  function say(event: CoreEvent): void {
    if (!alone) channel.say(coreEventLine(event))
  }

  /** Erst nach dem Start: Endete er, während die Tür noch öffnet, bliebe ihre Datei liegen. */
  function settle(): void {
    if (!core || door.state === 'opening') return
    if (!announced) {
      announced = true
      if (door.state === 'closed') leaving = true
      say(
        door.state === 'closed'
          ? { event: 'closed', reason: door.reason }
          : { event: 'ready', server: core.serverOn ? 'on' : 'off' }
      )
    }
    if (!asked && !leaving) return
    // Ein Versuch ist damit getan; hält Electron das Beenden noch auf, zählt ein weiteres Strg+C neu.
    const answer = asked
    asked = false
    clearTimeout(again)
    if (core.stop()) return
    if (answer) say({ event: 'busy' })
    if (leaving) again = setTimeout(settle, END_AGAIN_MS)
  }
  function stop(): void {
    asked = true
    settle()
  }
  function leave(): void {
    if (leaving) return
    leaving = true
    settle()
  }

  channel.onLine((line) => line === CORE_STOP_LINE && stop())
  channel.onEnd(() => {
    alone = true
    leave()
  })
  void shell.whenReady().then(() => channel.onSignal((signal) => (signal === 'stop' ? stop() : leave())))
  return compose(parts, shell, {
    quitAsked({ quiet, visible }) {
      if (!starting() && (quiet || visible)) return false
      // Erst nach dem Ereignis: Ein `app.quit()` noch darin überginge Electron, sobald es angehalten ist.
      setTimeout(stop, 0)
      return true
    },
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
