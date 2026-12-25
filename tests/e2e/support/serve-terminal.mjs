// `minimap serve` in einem echten Terminal (node-pty) gegen den Testbau, mit einem eigenen Profil neben dem des Laufs
// (agenten-zugriff/32). Strg+C geht als Zeichen an das Terminal: So kommt es auf jedem System an wie beim Nutzer,
// auch unter Windows, wo ein Signal an ein Kind den Prozess hart beendet.
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect } from '@playwright/test'
import { bundleProgram } from '../../../scripts/lib/node-sea.mjs'
import { definedEnvironment, killTree } from './app-process.mjs'
import { inMain } from './main-inspector.mjs'
import { freePort } from './mcp-endpoint.mjs'

const require = createRequire(import.meta.url)

/**
 * Die Signale, die ein Fall dem Kern schickt. Unter Windows keine: Dort beendet `process.kill` einen anderen Prozess
 * hart.
 * @type {readonly NodeJS.Signals[]}
 */
export const coreSignals = process.platform === 'win32' ? [] : ['SIGTERM', 'SIGINT', 'SIGHUP']

/**
 * Ob der Kern ein Fenster öffnen kann. Unter Linux braucht es eine Anzeige (`run.mjs` stellt eine virtuelle): Mit
 * `--ozone-platform=headless` stürzt Electron 45 dabei ab.
 */
export const canOpenWindows = process.platform !== 'linux' || !!process.env.DISPLAY || !!process.env.WAYLAND_DISPLAY

/** Ein eigenes Profil mit der gebündelten CLI darin; `close` räumt es weg. */
export async function serveProfile() {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'minimap-serve-')))
  const cli = join(root, 'minimap.cjs')
  await bundleProgram(resolve(import.meta.dirname, '../fixtures/serve-cli-entry.mjs'), cli)
  const doorFile = join(root, 'profile', 'agent-api', 'door.json')
  // Über den Port zählt der Test die Seiten des Kerns: Playwright kann sich an einen Enkel nicht hängen.
  const port = await freePort()
  const inspector = await freePort()
  const out = process.env.MINIMAP_E2E_OUT ?? resolve(import.meta.dirname, '../../../out-e2e')
  const program = {
    file: String(require('electron')),
    args: [join(out, 'main', 'index.js'), `--remote-debugging-port=${port}`, `--inspect=127.0.0.1:${inspector}`]
  }
  const { MINIMAP_AGENT_TOKEN: _agent, MINIMAP_CLIENT_TOKEN: _client, ...inherited } = definedEnvironment()
  const env = {
    ...inherited,
    MINIMAP_LANGUAGE: 'de',
    MINIMAP_E2E_ROOT: root,
    MINIMAP_E2E_SERVE: JSON.stringify({ program, doorFile })
  }
  /** @type {import('node-pty').IPty[]} */
  const terminals = []

  /**
   * Ein Aufruf der CLI wie aus einem zweiten Terminal.
   * @param {...string} args
   * @returns {Promise<{ stdout: string, stderr: string, exitCode: unknown }>}
   */
  const run = (...args) =>
    new Promise((done) =>
      execFile(process.execPath, [cli, ...args], { env }, (error, stdout, stderr) =>
        done({ stdout, stderr, exitCode: error ? error.code : 0 })
      )
    )

  /** @param {string} body */
  const inCore = (body) => inMain(inspector, body)
  /** @param {string} code */
  const inPage = (code) => inCore(`return inWindow(${JSON.stringify(code)})`)

  /**
   * Startet die App ein zweites Mal im selben Profil: Der Kern öffnet dafür ein Fenster. Darin eine Umgebung mit einer
   * Shell, in der ein Programm läuft (`warten`, fixtures/fake-shell.cjs); danach ist das Fenster verborgen.
   */
  async function hiddenWork() {
    const project = join(root, 'projekt')
    await mkdir(project)
    const [entry] = program.args
    await new Promise((done) => execFile(program.file, [String(entry)], { env }, done))
    await expect.poll(() => inCore('return windows().length')).toBe(1)
    await inCore(`
      globalThis.__minimapHost.dialog.chooseFolder = async () => ${JSON.stringify(project)}
      setTimeout(() => void inWindow('window.minimap.environments.choose()').catch(() => {}), 0)`)
    // Das Fenster der Umgebung ersetzt die Startseite; erst danach gilt `inWindow` wieder einem bleibenden Fenster.
    const titles = () => inCore('return windows().map((window) => window.getTitle())')
    await expect.poll(titles).toEqual([expect.stringContaining('projekt')])
    await expect.poll(() => inPage('typeof window.minimap')).toBe('object')
    await inPage(`window.minimap.shell.open({ shellId: 'arbeit', size: { cols: 80, rows: 24 } })`)
    // Eine Eingabe, bevor die Shell liest, geht verloren: tippen, bis das Programm läuft.
    const started = async () => {
      if (await workRuns()) return true
      await inPage(`window.minimap.shell.kept().then(([{ terminalId }]) =>
        window.minimap.terminal.write({ terminalId, data: 'warten\\r' }))`)
      return false
    }
    await expect.poll(started, { intervals: [500, 1_000] }).toBe(true)
    await inCore('windows()[0].hide()')
  }

  /** Läuft das Programm in der Shell von `hiddenWork` noch? */
  const workRuns = () => inPage(`window.minimap.shell.program({ shellId: 'arbeit' }).then(({ running }) => running)`)

  /** Startet `minimap serve` im Terminal. */
  function serve() {
    const terminal = require('node-pty').spawn(process.execPath, [cli, 'serve'], { env, cols: 200, rows: 30 })
    terminals.push(terminal)
    let text = ''
    terminal.onData((/** @type {string} */ chunk) => void (text += chunk))
    /** @type {{ exitCode?: number }} */
    const ended = {}
    terminal.onExit((/** @type {{ exitCode: number }} */ { exitCode }) => void (ended.exitCode = exitCode))
    return {
      text: () => text,
      exitCode: () => ended.exitCode,
      interrupt: () => terminal.write('\x03'),
      /** Ein Signal an den Kern selbst, wie `kill` oder `systemctl stop`. @param {NodeJS.Signals} name */
      signalCore: async (name) => void process.kill(await inCore('return process.pid'), name),
      /** Das Ende der CLI ohne jeden Abbau, wie nach einem Absturz. */
      kill: () => process.kill(terminal.pid, 'SIGKILL')
    }
  }

  return {
    run,
    serve,
    inCore,
    hiddenWork,
    workRuns,
    doorOpen: () => existsSync(doorFile),
    /** Die Seiten, die der Kern offen hat, Fenster wie verborgene. */
    async pages() {
      const answer = await fetch(`http://127.0.0.1:${port}/json/list`)
      const targets = /** @type {{ type: string }[]} */ (await answer.json())
      return targets.filter(({ type }) => type === 'page').length
    },
    async close() {
      // Ein Kern mit laufender Arbeit überlebt die CLI, etwa nach einem gescheiterten Fall.
      const core = await inCore('return process.pid').catch(() => undefined)
      if (core) await killTree(core)
      for (const terminal of terminals)
        try {
          process.kill(terminal.pid, 'SIGKILL')
        } catch {
          // Schon zu Ende.
        }
      await rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 })
    }
  }
}
