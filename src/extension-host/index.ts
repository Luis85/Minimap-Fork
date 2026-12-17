/**
 * Einstieg des Erweiterungs-Host-Prozesses (architecture/115, ADR 0024): ein
 * `utilityProcess`, den der Kern startet (`adapters/electron/extension-host-port.ts`).
 * Nur hier steht `process.parentPort` (Lint `allowedCalls.parentPort`). Kommt
 * keine Verbindung zustande, endet der Prozess; der Kern sieht sein Ende.
 * Was der Host danach lädt, kommt mit erweiterungen/12.
 */
import { connectToCore } from './connect'

void connectToCore(process.parentPort).then((connected) => {
  if ('reason' in connected) process.exit(1)
})
