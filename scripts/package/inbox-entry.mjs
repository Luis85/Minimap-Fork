/// <reference types="electron-vite/node" />
// Programmeinstieg für das eigenständige Inbox-Bündel. Die Adapter verwenden
// dieselben Modulpfad-Typen wie der Hauptprozess.
import { runInboxStdio } from '../../src/main/app/inbox-stdio.ts'

// Keine Dateinamen, fremden Fehlertexte oder Protokollinhalte ausgeben.
void runInboxStdio()
  .catch(() => false)
  .then((ok) => {
    if (!ok) {
      process.stderr.write('minimap-inbox: unavailable\n')
      process.exitCode = 1
    }
  })
