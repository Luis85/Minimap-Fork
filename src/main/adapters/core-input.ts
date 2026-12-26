/**
 * Adapter „Eingabe von der CLI“ (agenten-zugriff/32): der Strom, über den der Kern ohne Fenster die Zeilen der CLI liest
 * und an dessen Ende er merkt, dass sie fort ist.
 *
 * Unter Windows ersetzt Electron `process.stdin` durch einen Strom, der sofort zu Ende ist, auch wenn stdin eine offene
 * Pipe ist (gemessen mit Electron 45.7.0). Der Kern hielte die CLI gleich nach dem Start für fort.
 * Der Deskriptor 0 selbst ist heil: Direkt geöffnet trägt er die Zeilen, und stirbt die CLI, auch hart, meldet er das
 * Ende sofort. Das andere Ende hat nur der Prozess, der den Kern gestartet hat; einen Namen, an dem sich ein anderer
 * anmelden könnte, gibt es nicht.
 */
import { Socket } from 'node:net'
import type { Readable } from 'node:stream'
import type { PlatformId } from '../ports/host-platform'

/** Die Eingabe des laufenden Prozesses. */
export function cliInput(system: PlatformId): Readable {
  if (system !== 'win32') return process.stdin
  try {
    return new Socket({ fd: 0, readable: true, writable: false })
  } catch {
    // Keine Pipe, etwa `Minimap.exe serve` ohne die CLI: Es gibt niemanden, der den Kern offen hält.
    return process.stdin
  }
}
