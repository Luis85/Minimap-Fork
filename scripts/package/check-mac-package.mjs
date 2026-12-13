// Prüft nach `build:mac` die App (technik/184): das Programm in
// Minimap.app/Contents/MacOS und seine Electron-Fuses (technik/102), dazu
// ripgrep außerhalb des asar-Archivs (suche/06). Die
// weitere Inhaltsprüfung und der Starttest bleiben technik/45.
// Auf einem Mac noch nicht gelaufen.
//
// `node scripts/package/check-mac-package.mjs [Pfad zu Minimap.app]`
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fuseProblems } from '../lib/fuses.mjs'
import { inboxPackageProblems, macProgramPath, ripgrepProblem } from '../lib/package-check.mjs'

const root = resolve(import.meta.dirname, '..', '..')
const app = resolve(process.argv[2] ?? join(root, 'dist', 'mac-arm64', 'Minimap.app'))
const program = macProgramPath(app)

const problems = existsSync(program) ? fuseProblems(program) : [`Im Paket fehlt ${program}`]
problems.push(...inboxPackageProblems(join(app, 'Contents', 'Resources'), 'minimap-inbox'))
const ripgrep = ripgrepProblem(join(app, 'Contents', 'Resources'), 'darwin-arm64')
if (ripgrep) problems.push(ripgrep)
if (problems.length) {
  for (const problem of problems) console.error(problem)
  process.exit(1)
}
console.log(`Paket enthält ${program} mit den vorgesehenen Fuses und ripgrep`)
