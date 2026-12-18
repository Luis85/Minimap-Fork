// Übernimmt die E2E-Zeiten aus CI-Läufen nach tests/e2e/timings.json (testing/109):
//   npm run e2e:zeiten -- <lauf-id|link> [<lauf-id|link> …] [--fresh] [--repo=<besitzer>/<repo>]
// Den Lauf nennt das Issue mit dem Label `e2e-zeiten`, das der Nachtlauf bei einer Verschiebung der Teile anlegt
// (scripts/nachtlauf/zeiten-melden.mjs). Das Skript lädt je Lauf die Diagnose-Artefakte der Linux-Teile
// (`electron-e2e-diagnostics-linux-<i>`) nach artifacts/ci/<lauf>/<artefakt>/ und ruft
// scripts/measure/e2e-timings.mjs --write mit allen Ordnern: je Datei der Median aus bisheriger Zeit und allen Läufen.
// Danach committen und das Issue schließen.
import { spawnSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { ghFailure, parseJson, reasonText, runView } from '../lib/ci-failures.mjs'
import { parseRunIds, timingsArtifacts } from '../lib/e2e-zeiten.mjs'

const root = resolve(import.meta.dirname, '../..')
const args = process.argv.slice(2)
const repo = args.find((arg) => arg.startsWith('--repo='))?.slice('--repo='.length)
const env = repo ? { ...process.env, GH_REPO: repo } : process.env
const usage = 'Aufruf: npm run e2e:zeiten -- <lauf-id|link> [<lauf-id|link> …] [--fresh] [--repo=<besitzer>/<repo>]'

/** Beendet mit Meldung, ohne Stacktrace. @param {string} message @param {number} [code] @returns {never} */
function refuse(message, code = 1) {
  console.error(message)
  process.exit(code)
}

/**
 * Ruft `gh` auf; ein Fehler beendet mit seinem Grund.
 * @param {string[]} command
 * @returns {string}
 */
function gh(command) {
  const outcome = spawnSync('gh', command, { cwd: root, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  if (outcome.error || outcome.status !== 0) {
    const code = /** @type {NodeJS.ErrnoException | undefined} */ (outcome.error)?.code
    const stderr = outcome.stderr ?? ''
    refuse(`${reasonText(ghFailure({ code, status: outcome.status, stderr }))}\n${stderr.trim().split('\n')[0] ?? ''}`)
  }
  return outcome.stdout
}

/**
 * Lädt die Artefakte der Linux-Teile eines Laufs und gibt ihre Ordner zurück.
 * @param {number} id
 * @returns {string[]}
 */
function download(id) {
  const run = runView(parseJson(gh(['run', 'view', String(id), '--json', 'databaseId,workflowName,url,jobs'])))
  if (!run) refuse(`gh run view ${id}: Antwort ohne Lauf.`)
  const names = timingsArtifacts(
    gh([
      'api',
      '--paginate',
      `repos/{owner}/{repo}/actions/runs/${id}/artifacts`,
      '--jq',
      '.artifacts[] | select(.expired | not) | .name'
    ]).split('\n')
  )
  if (!names.length) refuse(`Lauf ${id} (${run.workflowName ?? '?'}) hat keine Diagnose-Artefakte der Linux-Teile.`)
  console.log(`Lauf ${id} (${run.workflowName ?? '?'}): ${names.join(', ')}`)
  return names.map((name) => {
    const dir = join(root, 'artifacts', 'ci', String(id), name)
    // `gh run download` legt keine Datei über eine vorhandene: Ein zweiter Aufruf lädt neu.
    rmSync(dir, { recursive: true, force: true })
    gh(['run', 'download', String(id), '--name', name, '--dir', dir])
    return dir
  })
}

const ids = parseRunIds(args.filter((arg) => !arg.startsWith('--')))
if (!Array.isArray(ids)) refuse(ids.reason === 'invalid-run' ? `Kein Lauf: ${ids.value}\n${usage}` : usage, 2)
else {
  gh(['auth', 'status'])
  const dirs = ids.flatMap(download)
  const fresh = args.includes('--fresh') ? ['--fresh'] : []
  const measure = join(root, 'scripts', 'measure', 'e2e-timings.mjs')
  const outcome = spawnSync(process.execPath, [measure, ...dirs, '--write', '--top=0', ...fresh], {
    cwd: root,
    stdio: 'inherit'
  })
  process.exit(outcome.status ?? 1)
}
