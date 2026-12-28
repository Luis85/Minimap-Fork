/**
 * Die Ereignisse der Einstellungsschicht, bevor es den Sink gibt (app-rahmen/120): Sprache und Menüs brauchen
 * Einstellungen schon beim Start, der Sink entsteht erst mit den Anbietern. Was bis dahin geschieht, wartet und geht
 * beim Verbinden der Reihe nach hinaus. Eigenes Modul ohne die Ablagen, damit die Phasen keinen Adapter mitladen.
 */
import type { SettingsEvents } from '../settings'

/** Für einen Einstieg ohne Sink und ohne Fenster: Niemand hört. */
export const noSettingsEvents: SettingsEvents = { publish() {}, on: () => () => {} }

export function settingsEvents(): SettingsEvents & { connect(events: SettingsEvents): void } {
  const waiting: ((events: SettingsEvents) => void)[] = []
  let connected: SettingsEvents | undefined
  function whenConnected(use: (events: SettingsEvents) => void): void {
    if (connected) use(connected)
    else waiting.push(use)
  }
  function on(...args: Parameters<SettingsEvents['on']>): () => void {
    let stop: (() => void) | undefined
    let isStopped = false
    whenConnected((events) => {
      if (!isStopped) stop = events.on(...args)
    })
    return () => {
      isStopped = true
      stop?.()
    }
  }
  return {
    publish: (name, payload) => whenConnected((events) => events.publish(name, payload)),
    on: on as SettingsEvents['on'],
    connect(events) {
      connected = events
      for (const use of waiting.splice(0)) use(events)
    }
  }
}
