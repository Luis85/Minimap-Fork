// `npm run check:push` (infrastructure/31): vor dem Push, was sonst erst die CI meldet. Typen, Format, oxlint, toter Code und
// Grenzen (`quality:static`, dasselbe wie in der Schnellprüfung der CI) über alles; ESLint nur für die Dateien, die der
// Zweig seit der Merge-Basis zu main geändert hat, auch nicht committete; dazu die Regeltests, die oft brechen, und das
// Einstiegsbudget, wenn die Änderung den Einstieg trifft. Was wann läuft, steht in scripts/lib/check-push.mjs. Jede Prüfung
// läuft, auch wenn eine andere scheitert; am Ende stehen die gescheiterten. Ohne Unit-Tests: Die fährt `check:fast`.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { changedFiles, checkPushLanes } from '../lib/check-push.mjs'
import { mergeBase } from '../lib/merge-base.mjs'
import { runLanesInTerminal } from '../lib/parallel-steps.mjs'

// npm setzt `npm_execpath` auf sein eigenes Skript; damit startet jeder Schritt dieselbe npm-Fassung.
const npmCli = process.env['npm_execpath']
if (!npmCli) {
  console.error('Über `npm run check:push` starten: npm_execpath fehlt.')
  process.exit(2)
}
const root = resolve(import.meta.dirname, '..', '..')
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
const base = mergeBase()
const changed = changedFiles(
  // Gegen den Arbeitsordner, nicht gegen HEAD: So zählen auch nicht committete Änderungen.
  git('diff', '--name-only', '--no-renames', '-z', base),
  git('ls-files', '--others', '--exclude-standard', '-z')
)
const lanes = checkPushLanes(process.execPath, root, npmCli, changed, (file) => existsSync(join(root, file)))
// Auch, was wegfällt, ist so zu sehen: ohne „npm run budget“ traf die Änderung den Einstieg nicht.
const names = lanes.flat(2).map(({ name }) => name)
console.log(`${changed.length} geänderte Dateien seit ${base.slice(0, 9)}. Läuft: ${names.join(', ')}`)
process.exit(await runLanesInTerminal(lanes, root))
