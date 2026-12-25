// `minimap serve` in einem echten Terminal (node-pty) gegen den Testbau, mit einem eigenen Profil neben dem des Laufs
// (agenten-zugriff/32). Strg+C geht als Zeichen an das Terminal: So kommt es auf jedem System an wie beim Nutzer,
// auch unter Windows, wo ein Signal an ein Kind den Prozess hart beendet.
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { bundleProgram } from '../../../scripts/lib/node-sea.mjs'
import { definedEnvironment } from './app-process.mjs'
import { freePort } from './mcp-endpoint.mjs'

const require = createRequire(import.meta.url)

/** Ein eigenes Profil mit der gebündelten CLI darin; `close` räumt es weg. */
export async function serveProfile() {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'minimap-serve-')))
  const cli = join(root, 'minimap.cjs')
  await bundleProgram(resolve(import.meta.dirname, '../fixtures/serve-cli-entry.mjs'), cli)
  const doorFile = join(root, 'profile', 'agent-api', 'door.json')
  // Über den Port zählt der Test die Seiten des Kerns: Playwright kann sich an einen Enkel nicht hängen.
  const port = await freePort()
  const out = process.env.MINIMAP_E2E_OUT ?? resolve(import.meta.dirname, '../../../out-e2e')
  const program = {
    file: String(require('electron')),
    args: [join(out, 'main', 'index.js'), `--remote-debugging-port=${port}`]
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
      /** Das Ende der CLI ohne jeden Abbau, wie nach einem Absturz. */
      kill: () => process.kill(terminal.pid, 'SIGKILL')
    }
  }

  return {
    run,
    serve,
    doorOpen: () => existsSync(doorFile),
    /** Die Seiten, die der Kern offen hat, Fenster wie verborgene. */
    async pages() {
      const answer = await fetch(`http://127.0.0.1:${port}/json/list`)
      const targets = /** @type {{ type: string }[]} */ (await answer.json())
      return targets.filter(({ type }) => type === 'page').length
    },
    async close() {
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
