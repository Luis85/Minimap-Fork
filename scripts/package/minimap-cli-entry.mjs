/// <reference types="electron-vite/node" />
// Programmeinstieg der CLI `minimap` (agenten-zugriff/16). Nur hier stehen `process.argv`, `process.env` und die
// Ausgabe; das Programm selbst ist `runMinimapCli` und kennt nur, was es hereinbekommt.
import { runMinimapCli } from '../../src/main/app/minimap-cli.ts'
import { writeCliOutput } from '../../src/main/app/minimap-cli-write.ts'
import { processOutlet } from '../../src/main/app/minimap-cli-stream.ts'
import { hostServe } from '../../src/main/app/minimap-serve-host.ts'

void runMinimapCli({
  argv: process.argv.slice(2),
  env: process.env,
  cwd: process.cwd(),
  stdin: process.stdin,
  interactive: process.stdin.isTTY === true,
  serve: hostServe({ env: process.env }),
  outlet: processOutlet(process.stdout, process, () => process.exit()),
  locale: Intl.DateTimeFormat().resolvedOptions().locale
})
  .then((output) => writeCliOutput(output, process))
  // Keine Dateinamen oder fremden Fehlertexte ausgeben.
  .catch(() => {
    process.stderr.write('minimap: failed\n')
    process.exitCode = 1
  })
