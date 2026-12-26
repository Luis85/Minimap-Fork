// Startet den Kern ohne Fenster aus dem gepackten Linux-Paket auf einem Rechner ohne Anzeige (agenten-zugriff/36):
// `minimap serve` mit der CLI im Paket, dann `minimap core status --json`, dann Strg+C. Der Lauf nimmt sich DISPLAY und
// WAYLAND_DISPLAY selbst weg und startet nie unter xvfb-run; smoke-linux-package.mjs daneben prüft das Paket mit Anzeige.
//
// Ausgegeben werden die Zeit bis „bereit“, der Aufruf des Kerns samt seinen Schaltern und die Hülle der Antwort;
// scheitert der Start, die Fehlerzeilen der CLI. Nicht als root: Chromium startet dort nur ohne Sandbox.
//
// `node scripts/package/serve-linux-package.mjs [Ordner der entpackten App]`
import { execFile, spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { until } from '../lib/devtools.mjs'
import { emptyLoginHome } from '../lib/login-home.mjs'
import { endProblem, startProblem, statusProblem } from '../lib/serve-verdict.mjs'

const READY_WITHIN_MS = 40_000
const END_WITHIN_MS = 15_000
/** Was der Lauf nicht erbt: die Anzeige und was die CLI oder Electron umlenkt. */
const NOT_INHERITED = [
  'DISPLAY',
  'WAYLAND_DISPLAY',
  'ELECTRON_RUN_AS_NODE',
  'MINIMAP_AGENT_DOOR',
  'MINIMAP_AGENT_TOKEN',
  'CLAUDE_CONFIG_DIR'
]

/** Ein frisches Profil mit einem Client-Token, dem `see` für den Ordner `project` schon erteilt ist. */
function prepare(work) {
  const project = join(work, 'Projekt')
  const profile = join(work, 'config', 'Minimap')
  mkdirSync(project)
  mkdirSync(join(profile, 'agent-api'), { recursive: true })
  const token = `mmc_${randomBytes(32).toString('base64url')}`
  const hash = createHash('sha256').update(token, 'utf8').digest('hex')
  const entry = { clientId: 'paket', name: 'Paket', environment: project, hash, hint: '', createdAt: 0 }
  writeFileSync(join(profile, 'agent-api', 'clients.json'), JSON.stringify({ version: 1, tokens: [entry] }))
  const agentApiAccess = { [project]: { 'client:paket': 'see' } }
  writeFileSync(join(profile, 'settings.json'), JSON.stringify({ setupAutoOffer: false, agentApiAccess }))
  const env = {
    ...process.env,
    ...emptyLoginHome(join(work, 'home')),
    XDG_CONFIG_HOME: join(work, 'config'),
    MINIMAP_LANGUAGE: 'de',
    MINIMAP_CLIENT_TOKEN: token
  }
  for (const name of NOT_INHERITED) delete env[name]
  return { project, env }
}

const running = (child) => child.exitCode === null && child.signalCode === null

/** Der Kern ist das eine Kind der CLI; `undefined`, solange es keins gibt. */
function coreOf(cli) {
  try {
    const [pid] = readFileSync(`/proc/${cli.pid}/task/${cli.pid}/children`, 'utf8').trim().split(' ')
    return Number(pid) || undefined
  } catch {
    return undefined
  }
}

/** Führt die CLI bis zum Ende aus; `code` ist ihr Exitcode, nach der Zeitgrenze das Signal. */
const finished = (cli, args, options) =>
  new Promise((done) =>
    execFile(cli, args, options, (error, stdout, stderr) =>
      done({ code: error ? (error.code ?? error.signal) : 0, stdout, stderr })
    )
  )

/** `minimap core status --json` wie aus einem zweiten Terminal; ergibt den Fehler oder nichts. */
async function askStatus(cli, { project, env }) {
  const answer = await finished(cli, ['core', 'status', '--json'], { cwd: project, env, timeout: 15_000 })
  console.log(`minimap core status --json (Exitcode ${answer.code}):\n${answer.stdout}${answer.stderr}`)
  return statusProblem(answer)
}

/** Wartet auf „bereit“ und nennt die Zeit dorthin; ergibt den Fehler oder nichts. */
async function whenReady(serve, output) {
  const started = performance.now()
  await until(() => output.stdout !== '' || !running(serve), Boolean, READY_WITHIN_MS)
  const problem = startProblem({ running: running(serve), stdout: output.stdout })
  if (!problem) console.log(`minimap serve: ${output.stdout.trim()} nach ${Math.round(performance.now() - started)} ms`)
  return problem
}

/** Strg+C an die CLI, dann das Urteil über ihr Ende und das des Kerns. */
async function interrupted(serve, core) {
  serve.kill('SIGINT')
  await until(() => !running(serve), Boolean, END_WITHIN_MS)
  const { exitCode, signalCode } = serve
  return endProblem({ exitCode, signalCode, core, coreLeft: existsSync(`/proc/${core}`) })
}

/** Vom Start bis zum Ende des Kerns; ergibt den Fehler oder nichts. */
async function exercise(serve, output, cli, prepared) {
  const unready = await whenReady(serve, output)
  if (unready) return unready
  const core = coreOf(serve)
  if (!core) return 'Die CLI hat keinen Kern als Kind.'
  console.log(`Aufruf des Kerns: ${readFileSync(`/proc/${core}/cmdline`, 'utf8').split('\0').join(' ').trim()}`)
  const problem = await askStatus(cli, prepared)
  const ended = await interrupted(serve, core)
  return problem ?? ended
}

/** Beendet hart, was nach einem Fehler noch läuft. Der Kern ist abgelöst: Mit der CLI allein bliebe er zurück. */
function killLeft(serve) {
  if (!running(serve)) return
  const core = coreOf(serve)
  if (core) process.kill(core, 'SIGKILL')
  serve.kill('SIGKILL')
}

/** Der ganze Lauf in einem eigenen Ordner, der danach weg ist; ergibt den Fehler oder nichts. */
async function serveOnce(cli) {
  const work = realpathSync(mkdtempSync(join(tmpdir(), 'minimap-serve-')))
  const prepared = prepare(work)
  const serve = spawn(cli, ['serve'], { cwd: prepared.project, env: prepared.env, stdio: ['ignore', 'pipe', 'pipe'] })
  const output = { stdout: '', stderr: '' }
  for (const name of ['stdout', 'stderr']) serve[name].setEncoding('utf8').on('data', (text) => (output[name] += text))
  try {
    return await exercise(serve, output, cli, prepared)
  } finally {
    if (output.stderr) console.error(`minimap serve auf stderr:\n${output.stderr}`)
    killLeft(serve)
    rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 })
  }
}

const app = resolve(process.argv[2] ?? join(import.meta.dirname, '..', '..', 'dist', 'linux-unpacked'))
const cli = join(app, 'resources', 'bin', 'minimap')
if (process.geteuid?.() === 0) {
  console.warn('minimap serve entfällt als root unter Linux. Bitte als gewöhnlicher Nutzer testen.')
  process.exit(0)
}
const problem = existsSync(cli) ? await serveOnce(cli) : `${cli} fehlt. Erst „npm run build:linux“.`
if (problem) {
  console.error(`Kern ohne Anzeige gescheitert: ${problem}`)
  process.exit(1)
}
console.log('Kern ohne Anzeige gestartet, core.status beantwortet, mit Strg+C beendet.')
