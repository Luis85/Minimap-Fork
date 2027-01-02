#!/usr/bin/env node
/**
 * Der Dienst, der die App aus dem Quelltext laufen lässt und auf dem letzten geprüften Stand hält (remote-control/121).
 * Nur Linux mit systemd im Benutzerkonto. Rezept: `docs/howto/app-dienst.md`.
 *
 *   npm run app:dienst -- einrichten --worktree <Ordner> --branch <Branch auf GitHub>
 *   npm run app:dienst -- anhalten | fortsetzen | stand | entfernen
 */
import { execFile, spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, readlinkSync, rmSync, writeFileSync } from 'node:fs'
import { request } from 'node:https'
import { homedir, networkInterfaces } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs, promisify } from 'node:util'
import { chatCopies } from '../lib/app-dienst-chats.mjs'
import {
  keepRunning,
  nextVersion,
  opensOwnFolder,
  pathWithoutNpm,
  scopeRule,
  sessionEnvironment,
  unitOf,
  verdictOf
} from '../lib/app-dienst.mjs'

const UNIT = 'minimap-app.service'
const COMMAND_LIMIT_MS = 60_000
const xdg = (name, ...fallback) => process.env[name] || join(homedir(), ...fallback)
const unitFile = join(xdg('XDG_CONFIG_HOME', '.config'), 'systemd', 'user', UNIT)
const scopeFolder = join(unitFile, '..', scopeRule.folder)
const state = join(xdg('XDG_STATE_HOME', '.local', 'state'), 'minimap-app')
const paused = join(state, 'angehalten')
const requested = join(state, 'vorgemerkt')
/** Schreibt die App: Remote Control beginnt mit ihr, die Handyseite muss nach dem Start also antworten. */
const answering = join(state, 'handy')
/** Schreibt der Dienst: was die App dem Handy zum Update sagt. */
const told = join(state, 'zustand.json')
/** Die Kopien der Chats vor einem Update (remote-control/129). */
const copies = join(state, 'chats')
/** Wie `PORT` in `src/main/adapters/remote-control/index.ts`. */
const PHONE_PORT = 47831
/** So lange darf die App nach der Bitte, sich zu beenden, noch brauchen. */
const END_MS = 30_000

const say = (text) => console.log(text)
/** @returns {never} */
function fail(text) {
  console.error(text)
  process.exit(1)
}
const systemctl = (...args) => spawnSync('systemctl', ['--user', ...args], { encoding: 'utf8' })
function control(...args) {
  const { status, stderr } = systemctl(...args)
  if (status !== 0) fail(`systemctl ${args.join(' ')}: ${stderr?.trim() || 'gescheitert'}`)
}
const gitAt = (worktree) => (args) =>
  spawnSync('git', args, { cwd: worktree, encoding: 'utf8', timeout: COMMAND_LIMIT_MS })

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { worktree: { type: 'string' }, branch: { type: 'string' }, local: { type: 'string' } }
})

/** Der Branch des Worktrees, sonst endet der Befehl. */
function branchOf(worktree) {
  const { status, stdout } = gitAt(worktree)(['rev-parse', '--abbrev-ref', 'HEAD'])
  if (status !== 0 || stdout.trim() === 'HEAD') fail(`${worktree} ist kein Worktree mit einem Branch.`)
  return stdout.trim()
}

/** Schreibt die Unit und die Ergänzung für den Scope der App. */
function writeUnit(worktree, command) {
  mkdirSync(join(unitFile, '..'), { recursive: true })
  writeFileSync(unitFile, unitOf({ worktree, command, path: pathWithoutNpm(process.env.PATH ?? '') }))
  mkdirSync(scopeFolder, { recursive: true })
  writeFileSync(join(scopeFolder, scopeRule.file), scopeRule.text)
}

function setUp() {
  if (!values.worktree || !values.branch) return fail('Es fehlen --worktree <Ordner> und --branch <Branch auf GitHub>.')
  const worktree = resolve(values.worktree)
  const local = branchOf(worktree)
  // Das Skript aus dem Worktree, den der Dienst aktuell hält; ein neuer Stand gilt ab dem nächsten Start des Dienstes.
  const script = join(worktree, 'scripts', 'dev', basename(fileURLToPath(import.meta.url)))
  if (!existsSync(script)) fail(`${script} fehlt: Der Worktree braucht erst einen Stand mit diesem Dienst.`)
  const branches = ['--worktree', worktree, '--branch', values.branch, '--local', local]
  writeUnit(worktree, [process.execPath, script, 'lauf', ...branches])
  control('daemon-reload')
  control('enable', UNIT)
  say(`Eingerichtet. Beginnt mit der nächsten Anmeldung oder jetzt: systemctl --user start ${UNIT}`)
}

/** Nimmt dem Benutzerkonto die Unit wieder, wenn es sie gibt. */
function removeUnit() {
  if (!existsSync(unitFile)) return
  control('disable', UNIT)
  rmSync(unitFile)
  rmSync(join(scopeFolder, scopeRule.file), { force: true })
  control('daemon-reload')
}

function remove() {
  if (systemctl('is-active', UNIT).stdout.trim() === 'active')
    fail(`Der Dienst läuft. Erst die App beenden, dann noch einmal; sein Protokoll: journalctl --user -u ${UNIT}`)
  removeUnit()
  // Die Kopien der Chats löscht nur der Nutzer.
  for (const path of [paused, requested, answering, told]) rmSync(path, { force: true })
  say(existsSync(copies) ? `Entfernt. Die Kopien der Chats bleiben unter ${copies}` : 'Entfernt.')
}

const isElectron = (pid) => basename(readlinkSync(`/proc/${pid}/exe`)) === 'electron'

/** Das Fenster der App im Prozessbaum unter `pid`: Nur sie selbst kann sich ordentlich beenden. */
function appUnder(pid) {
  const children = readFileSync(`/proc/${pid}/task/${pid}/children`, 'utf8').split(' ').filter(Boolean)
  for (const child of children) {
    const found = appFrom(child)
    if (found) return found
  }
  return undefined
}
/** Dasselbe für `pid` selbst und alles darunter. */
function appFrom(pid) {
  try {
    return isElectron(pid) ? Number(pid) : appUnder(pid)
  } catch {
    // Der Prozess endete gerade.
    return undefined
  }
}

/**
 * Die Prozessnummer, solange er läuft.
 * @param {import('node:child_process').ChildProcess | undefined} app
 */
const runningPid = (app) => (app?.exitCode === null && app.signalCode === null ? app.pid : undefined)

/** Bittet die App unter `npm` um ihr Ende, ohne Fenster `npm` selbst. */
const signalApp = (pid, name) => process.kill(appUnder(pid) ?? pid, name)

/** Ob die App schon aus diesem Worktree läuft, etwa von Hand gestartet. Ihr Stand darf sich nicht unter ihr ändern. */
function alreadyIn(worktree) {
  return readdirSync('/proc')
    .filter((name) => /^\d+$/.test(name))
    .some((pid) => {
      try {
        if (!isElectron(pid)) return false
        return (
          opensOwnFolder(readFileSync(`/proc/${pid}/cmdline`, 'utf8')) && readlinkSync(`/proc/${pid}/cwd`) === worktree
        )
      } catch {
        // Fremde und eben beendete Prozesse lassen sich nicht lesen.
        return false
      }
    })
}

/** Ob die Handyseite an einer Adresse dieses Rechners antwortet; ihr Zertifikat ist selbst ausgestellt. */
async function probe() {
  const addresses = Object.values(networkInterfaces()).flatMap((all) => all ?? [])
  const own = addresses.filter(({ family, internal }) => family === 'IPv4' && !internal)
  if (!own.length) return 'offline'
  const answers = await Promise.all(own.map(({ address }) => answersAt(address)))
  return answers.includes(true) ? 'yes' : 'no'
}
const answersAt = (address) =>
  new Promise((done) => {
    const options = { method: 'HEAD', rejectUnauthorized: false, timeout: 3_000 }
    const call = request(`https://${address}:${PHONE_PORT}/health`, options, (answer) => {
      answer.resume()
      done(answer.statusCode === 204)
    })
    call.on('timeout', () => call.destroy())
    call.on('error', () => done(false))
    call.end()
  })

function readState() {
  try {
    const { failed, held } = JSON.parse(readFileSync(told, 'utf8'))
    return { failed, held }
  } catch {
    // Noch nichts geschehen oder nicht lesbar: Dann weiß der Dienst von keinem gescheiterten Stand.
    return {}
  }
}

/**
 * Ein Warten, das sofort endet, wenn der Dienst angehalten wird.
 * @param {AbortSignal} signal
 * @returns {(ms: number) => Promise<void>}
 */
const waitUntil = (signal) => (ms) =>
  new Promise((done) => {
    const timer = setTimeout(finish, ms)
    function finish() {
      clearTimeout(timer)
      signal.removeEventListener('abort', finish)
      done(undefined)
    }
    if (signal.aborted) finish()
    else signal.addEventListener('abort', finish)
  })

/** Was GitHub zu den Ständen von `remote` weiß; `command` ruft `gh` im Worktree auf und liefert dessen Zeilen. */
const checksOf = (command, remote) => ({
  async verdict(commit) {
    const query = '.check_runs[] | {name, app: .app.slug, status, conclusion, started: .started_at}'
    const path = `repos/{owner}/{repo}/commits/${commit}/check-runs?per_page=100`
    const lines = await command('api', '--paginate', path, '--jq', query)
    return verdictOf(lines.map((line) => JSON.parse(line)))
  },
  /** Welche Commits Kopf des Branches waren, sagen die Läufe der CI; gleichnamige Branches anderer Repositorys zählen nicht. */
  heads() {
    const query = '.workflow_runs[] | select(.head_repository.id == .repository.id) | .head_sha'
    const path = `repos/{owner}/{repo}/actions/runs?per_page=100&branch=${encodeURIComponent(remote)}`
    return command('api', path, '--jq', query)
  }
})

const login = () => sessionEnvironment(systemctl('show-environment').stdout ?? '')
const hasScreen = (env) => !!(env.DISPLAY || env.WAYLAND_DISPLAY)

/** Die Umgebung der Anmeldung. Beim Anmelden steht der Bildschirm oft noch nicht bereit. */
async function desktop(wait, signal) {
  let found = login()
  while (!hasScreen(found) && !signal.aborted) {
    await wait(5_000)
    found = login()
  }
  return found
}

/** Sucht den Hauptprozess der App; nach ihrem Ende ist er im Prozessbaum nicht mehr zu finden. */
function searchMain(app) {
  let main
  const search = setInterval(() => {
    try {
      main = app.pid && appUnder(app.pid)
    } catch {
      // `npm` endete gerade.
    }
    if (main) clearInterval(search)
  }, 1_000)
  return { main: () => main, stop: () => clearInterval(search) }
}

/** Die App im Worktree mit dem, was `keepRunning` von ihr braucht; `app` ist der Prozess von `npm`. */
function launch(worktree, env, wait) {
  const app = spawn('npm', ['run', 'dev'], { cwd: worktree, env, stdio: 'inherit' })
  const { main, stop } = searchMain(app)
  const ended = new Promise((done) => {
    app.on('error', () => done(1))
    app.on('exit', (code) => done(code ?? 1))
  }).finally(stop)
  // Ein Scope, den systemd wegen Speichermangels beendete, bleibt mit diesem Ergebnis stehen, bis jemand es löscht.
  const starved = () =>
    !!main() && systemctl('show', `app-*-${main()}.scope`, '--property=Result').stdout?.trim() === 'Result=oom-kill'
  async function end() {
    for (const name of ['SIGTERM', 'SIGKILL']) {
      const pid = runningPid(app)
      if (!pid) return
      signalApp(pid, name)
      await Promise.race([ended, wait(END_MS)])
    }
    // Eine zweite Fassung daneben schriebe in dieselben Sessions: Dann endet lieber der Dienst.
    if (runningPid(app)) throw Error('Die App ließ sich nicht beenden')
  }
  return { app, ended, end, starved }
}

function run() {
  const { worktree, branch: remote, local } = values
  if (!worktree || !remote || !local) return fail('„lauf“ ruft nur der Dienst auf.')
  mkdirSync(state, { recursive: true })
  return serve({ worktree, remote, local })
}

async function serve({ worktree, remote, local }) {
  if (alreadyIn(worktree))
    return say('Aus diesem Worktree läuft schon eine App; erst sie beenden, dann den Dienst starten')
  const command = promisify(execFile)
  const options = { cwd: worktree, encoding: /** @type {const} */ ('utf8'), timeout: COMMAND_LIMIT_MS }
  const git = gitAt(worktree)
  const change = (...args) => command('git', args, options)
  const { verdict, heads } = checksOf(async (...args) => {
    const { stdout } = await command('gh', args, options)
    return stdout.split('\n').filter(Boolean)
  }, remote)
  const stopping = new AbortController()
  const { signal } = stopping
  const wait = waitUntil(signal)
  /** @type {import('node:child_process').ChildProcess | undefined} */
  let child
  for (const name of ['SIGTERM', 'SIGINT'])
    process.on(name, () => {
      stopping.abort()
      const pid = runningPid(child)
      if (pid) signalApp(pid, 'SIGTERM')
    })

  await keepRunning({
    say,
    wait,
    now: Date.now,
    stop: signal,
    async next(failed) {
      if (existsSync(paused)) return { held: 'paused' }
      await change('fetch', '--quiet', 'origin', `+refs/heads/${remote}:refs/remotes/origin/${remote}`)
      return nextVersion({ git, verdict, heads }, { remote, local, failed })
    },
    async apply(target) {
      const previous = git(['rev-parse', 'HEAD']).stdout.trim()
      await change('merge', '--ff-only', '--quiet', target)
      return previous
    },
    async back(commit) {
      // `--keep` verwirft nichts, was jemand inzwischen geändert hat, sondern bricht ab.
      await change('reset', '--keep', '--quiet', commit)
    },
    // Wie `app.getPath('userData')`: Electron nennt den Ordner nach `productName`.
    chats: chatCopies({ data: join(xdg('XDG_CONFIG_HOME', '.config'), 'Minimap'), folder: copies, now: Date.now }),
    expected: () => existsSync(answering),
    probe,
    state: { read: readState, write: (known) => writeFileSync(told, JSON.stringify(known)) },
    request: {
      put: (target) => writeFileSync(requested, target),
      drop: () => rmSync(requested, { force: true }),
      pending: () => existsSync(requested)
    },
    async start() {
      // Bildschirm und Sitzung können sich seit dem Start des Dienstes geändert haben; sein `PATH` gilt weiter.
      const { PATH } = process.env
      /** @type {NodeJS.ProcessEnv} */
      const env = { ...process.env, ...(await desktop(wait, signal)), PATH, MINIMAP_UPDATE_FOLDER: state }
      delete env.NODE_ENV
      if (signal.aborted) return { ended: Promise.resolve(0), end: async () => {}, starved: () => false }
      say(`Starte ${git(['rev-parse', '--short', 'HEAD']).stdout.trim()}`)
      const { app, ...started } = launch(worktree, env, wait)
      child = app
      return started
    }
  })
}

const commands = {
  einrichten: setUp,
  entfernen: remove,
  anhalten() {
    mkdirSync(state, { recursive: true })
    writeFileSync(paused, '')
    rmSync(requested, { force: true })
    say('Updates sind angehalten; die App läuft weiter.')
  },
  fortsetzen() {
    rmSync(paused, { force: true })
    say('Updates laufen wieder.')
  },
  stand() {
    const active = systemctl('is-active', UNIT).stdout?.trim()
    say(`Dienst: ${existsSync(unitFile) ? active : 'nicht eingerichtet'}`)
    say(`Updates: ${existsSync(paused) ? 'angehalten' : 'an'}`)
    if (existsSync(requested)) say(`Wartet auf Ruhe: ${readFileSync(requested, 'utf8')}`)
  },
  lauf: run
}
const chosen = Object.hasOwn(commands, positionals[0] ?? '') ? commands[positionals[0]] : undefined
if (!chosen) {
  console.error(
    'npm run app:dienst -- einrichten --worktree <Ordner> --branch <Branch> | anhalten | fortsetzen | stand | entfernen'
  )
  process.exit(2)
}
if (process.platform !== 'linux') fail('Den Dienst gibt es nur unter Linux mit systemd.')
await chosen()
// Ein offener Zeitgeber hielte den Dienst sonst noch zwei Minuten am Leben.
process.exit(0)
