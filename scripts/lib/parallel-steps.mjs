// Schritte nebeneinander (infrastructure/24): `npm run typecheck` und `npm run check:fast` starten ihre Teile zugleich statt
// nacheinander. Die vier Typprüfungen sind voneinander unabhängig; nacheinander kosteten sie die Summe (gemessen 185
// bis 300 s unter Last), nebeneinander etwa die längste (vue-tsc). Die Ausgabe eines Schritts erscheint am Stück, wenn
// er fertig ist; scheitert einer, scheitert der Lauf.
import { join } from 'node:path'
import { runChild } from './run-child.mjs'

// Inkrementell: Der Stand jeder Prüfung liegt in .tsbuildinfo/ im Arbeitsordner (je Worktree, nicht in node_modules,
// das Worktrees oft teilen; `*.tsbuildinfo` steht in .gitignore). Gemessen unter Last: vue-tsc 102 s beim ersten Lauf,
// 29 s danach, 47 s nach einer Änderung in einer Datei; tsc für den Hauptprozess 63 s, danach 18 s. TypeScript prüft
// jede Datei gegen ihren Stand, ein fremder oder alter Stand kostet nur Zeit. In der CI fehlt der Ordner: Dann prüft
// jeder Lauf alles.
const check = (name, project) => [
  '--noEmit',
  '--incremental',
  '--tsBuildInfoFile',
  `.tsbuildinfo/${name}.tsbuildinfo`,
  '-p',
  project
]

/** Die vier Typprüfungen mit dem Node-Programm `node` im Wurzelordner `root`. */
export function typecheckSteps(node, root) {
  const tsc = join(root, 'node_modules', 'typescript', 'bin', 'tsc')
  const vueTsc = join(root, 'node_modules', 'vue-tsc', 'bin', 'vue-tsc.js')
  return [
    {
      name: 'Typen: Hauptprozess und Skripte der Tests',
      file: node,
      args: [tsc, ...check('node', 'tsconfig.node.json')]
    },
    { name: 'Typen: E2E', file: node, args: [tsc, ...check('e2e', 'tests/e2e/tsconfig.e2e.json')] },
    // vue-tsc erschöpfte unter macOS den Standard-Heap von Node 24.
    {
      name: 'Typen: Oberfläche (vue-tsc)',
      file: node,
      args: ['--max-old-space-size=4096', vueTsc, ...check('web', 'tsconfig.web.json')]
    },
    { name: 'Typen: scripts/', file: node, args: [tsc, ...check('scripts', 'tsconfig.scripts.json')] }
  ]
}

/**
 * `check:fast`: Typprüfung, oxlint und die betroffenen Tests der Projekte node, node-io, dom, renderer-node, ssr und
 * clickdummy (`changed`: Argumente).
 */
export function checkFastSteps(node, root, changed) {
  const vitest = join(root, 'node_modules', 'vitest', 'vitest.mjs')
  const oxlint = join(root, 'node_modules', 'oxlint', 'bin', 'oxlint')
  return [
    ...typecheckSteps(node, root),
    { name: 'oxlint', file: node, args: [oxlint] },
    {
      name: 'Vitest (betroffene Tests)',
      file: node,
      args: [
        vitest,
        'run',
        '--passWithNoTests',
        ...changed,
        '--project',
        'node',
        '--project',
        'node-io',
        '--project',
        'dom',
        '--project',
        'renderer-node',
        '--project',
        'ssr',
        '--project',
        'clickdummy'
      ]
    }
  ]
}

const seconds = (ms) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`

/**
 * Startet alle `steps` zugleich mit `run` (liefert `{ code, out }`) und schreibt je Schritt eine Kopfzeile samt Ausgabe
 * über `log`, sobald er fertig ist. `code` null heißt: nicht gestartet oder abgebrochen.
 */
export async function runSteps(steps, run, { log, now }) {
  const failed = []
  await Promise.all(
    steps.map(async (step) => {
      const start = now()
      const { code, out } = await run(step)
      const ok = code === 0
      if (!ok) failed.push(step.name)
      const verdict = ok ? 'bestanden' : `FEHLGESCHLAGEN (Exit-Code ${code ?? 'keiner'})`
      log(`── ${step.name}: ${verdict} (${seconds(now() - start)})\n${out}`)
    })
  )
  const order = steps.map(({ name }) => name)
  return { ok: failed.length === 0, failed: failed.sort((a, b) => order.indexOf(a) - order.indexOf(b)) }
}

/** Für die Skripte: die Schritte im Ordner `root` starten, ihre Ausgabe ins Terminal; der Exit-Code des Ganzen. */
export async function runStepsInTerminal(steps, root) {
  const { ok } = await runSteps(steps, (step) => runChild(step.file, step.args, { cwd: root }), {
    log: (text) => process.stdout.write(text),
    now: () => performance.now()
  })
  return ok ? 0 : 1
}
