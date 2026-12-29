/// <reference types="electron-vite/node" />
// Die CLI `minimap` aus dem Quellstand (remote-control/147), wie scripts/package/minimap-cli-entry.mjs, nur mit dem Bau
// unter `out/` als Programm der App. `scripts/dev/serve.mjs` bündelt und startet sie. `MINIMAP_DEV_SERVE`: Programm und
// Tür als JSON; ohne `doorFile` gilt das Profil der App.
import { runMinimapCli } from '../../src/main/app/minimap-cli.ts'
import { writeCliOutput } from '../../src/main/app/minimap-cli-write.ts'
import { hostServe } from '../../src/main/app/minimap-serve-host.ts'

const { MINIMAP_DEV_SERVE = '', ...env } = process.env
const { program, doorFile } = JSON.parse(MINIMAP_DEV_SERVE)
void runMinimapCli({
  argv: process.argv.slice(2),
  env,
  cwd: process.cwd(),
  interactive: process.stdin.isTTY === true,
  serve: hostServe({ env, program: async () => program, doorFile }),
  locale: Intl.DateTimeFormat().resolvedOptions().locale
}).then((output) => writeCliOutput(output, process))
