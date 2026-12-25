/// <reference types="electron-vite/node" />
// Die CLI `minimap` für den Prozesstest von `minimap serve` (agenten-zugriff/32): dasselbe Programm wie
// scripts/package/minimap-cli-entry.mjs, nur mit dem Testbau als Programm der App und der Tür des Testprofils. Den
// Ort im Paket prüft tests/unit/main/adapters/core-launcher.platform.test.ts. `MINIMAP_E2E_SERVE`: beides als JSON.
import { agentDoorClient } from '../../../src/main/adapters/agent-api-door/client.ts'
import { runMinimapCli } from '../../../src/main/app/minimap-cli.ts'
import { hostServe } from '../../../src/main/app/minimap-serve-host.ts'

const { program, doorFile } = JSON.parse(process.env.MINIMAP_E2E_SERVE ?? '')
void runMinimapCli({
  argv: process.argv.slice(2),
  env: process.env,
  cwd: process.cwd(),
  locale: 'de-DE',
  door: agentDoorClient({ file: doorFile }),
  interactive: process.stdin.isTTY === true,
  serve: hostServe({ env: process.env, program: async () => program, doorFile })
}).then(({ stdout, stderr, exitCode }) => {
  process.stdout.write(stdout)
  process.stderr.write(stderr)
  process.exitCode = exitCode
})
