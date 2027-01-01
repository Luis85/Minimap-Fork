// Startet einen schweren Befehl, sobald auf dem Rechner Platz ist (testarchitektur/101, scripts/lib/machine-queue.mjs). Der
// Bedarf steht dort unter dem Namen des Befehls. Ein eigener Prozess, der nur wartet: Er meldet sich auch, während
// quality.mjs auf fallow wartet, und Stryker und electron-vite sind nicht unsere Skripte. Auf einem kleinen Linux-Rechner
// läuft der Befehl mit einer Speichergrenze (remote-control/329, scripts/lib/memory-limit.mjs).
//
// node scripts/quality/schwer.mjs check:fast scripts/quality/check-fast.mjs [<Argumente>]
import { spawn } from 'node:child_process'
import { NEEDS, isSmallMachine, takeTurn } from '../lib/machine-queue.mjs'
import { goFirst, hitLimit, limited, memoryLimit, watch } from '../lib/memory-limit.mjs'

const [name, script, ...args] = process.argv.slice(2)
if (!name || !script || !NEEDS[name]) {
  console.error(`Aufruf: node scripts/quality/schwer.mjs <Name> <Skript> […]; Namen: ${Object.keys(NEEDS).join(', ')}`)
  process.exit(2)
}
// Mit `--voll` hat ein Befehl einen eigenen Bedarf, wenn einer eingetragen ist.
await takeTurn(args.includes('--voll') && NEEDS[`${name} --voll`] ? `${name} --voll` : name)
if (isSmallMachine()) process.env['MINIMAP_TEST_WORKERS'] ??= '1'
// Einzeln gestartet, braucht die Typprüfung oft mehr als die Grenze und käme hier nie zu Ende (infrastructure/46). Vor der App
// endet sie trotzdem.
const limit = name === 'typecheck' ? undefined : memoryLimit()
if (limit || isSmallMachine()) goFirst()
const command = { file: process.execPath, args: [script, ...args] }
const { file, args: all } = limit ? limited(command.file, command.args, limit) : command
const child = spawn(file, all, { stdio: 'inherit' })
const unwatch = limit && watch(limit)
// Strg+C erreicht auch den Befehl; hier nur auf sein Ende warten, damit der Anteil so lange belegt bleibt.
process.on('SIGINT', () => {})
process.on('SIGTERM', () => child.kill('SIGTERM'))
child.on('error', (error) => {
  console.error(`${script} startet nicht: ${error.message}`)
  process.exit(2)
})
/** Ob der Befehl an seiner Speichergrenze endete. */
function endedAtLimit() {
  const stuck = unwatch?.()
  return !!limit && (hitLimit(limit.unit) || stuck)
}
child.on('close', (code) => {
  if (endedAtLimit()) {
    console.error(
      `${name} abgebrochen: Speichermangel, mehr als ${limit?.mb} MB (Grenze für kleine Rechner). Was offen blieb, prüft die CI.`
    )
    process.exit(1)
  }
  process.exit(code ?? 1)
})
