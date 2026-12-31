// `minimap serve` in einem echten Terminal (node-pty) gegen den Testbau, mit einem eigenen Profil neben dem des Laufs
// (agenten-zugriff/32). Strg+C geht als Zeichen an das Terminal: So kommt es auf jedem System an wie beim Nutzer,
// auch unter Windows, wo ein Signal an ein Kind den Prozess hart beendet.
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { execFile, spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { stripVTControlCharacters } from 'node:util'
import { expect } from '@playwright/test'
import { bundleProgram } from '../../../scripts/lib/node-sea.mjs'
import { definedEnvironment, killTree } from './app-process.mjs'
import { foreignCall } from './foreign-agent.mjs'
import { inMain } from './main-inspector.mjs'
import { freePort } from './mcp-endpoint.mjs'

const require = createRequire(import.meta.url)

/**
 * Die Signale, die ein Fall dem Kern schickt. Unter Windows keine: Dort beendet `process.kill` einen anderen Prozess
 * hart.
 * @type {readonly NodeJS.Signals[]}
 */
export const coreSignals = process.platform === 'win32' ? [] : ['SIGTERM', 'SIGINT', 'SIGHUP']

/** Lebt der Prozess noch? @param {number} pid */
export function alive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

export const rootWithoutSandbox = process.platform === 'linux' && process.geteuid?.() === 0
if (rootWithoutSandbox)
  console.warn('minimap serve entfällt als root unter Linux. Bitte als gewöhnlicher Nutzer testen.')

/**
 * Ob der Kern ein Fenster öffnen kann. Unter Linux braucht es eine Anzeige (`run.mjs` stellt eine virtuelle): Mit
 * `--ozone-platform=headless` stürzt Electron 45 dabei ab. Die virtuelle gibt es beim Listen der Fälle noch nicht;
 * darum sagt `run.mjs` sie an, sonst fehlten dieselben Fälle in der Liste, gegen die es den Lauf prüft.
 */
export const canOpenWindows =
  process.platform !== 'linux' ||
  !!process.env.DISPLAY ||
  !!process.env.WAYLAND_DISPLAY ||
  !!process.env.MINIMAP_E2E_VIRTUAL_DISPLAY

/** Ob es Rechner ohne Anzeige gibt: nur unter Linux. Ein Fall nimmt sie sich dort mit `display: false` selbst weg. */
export const canLackDisplay = process.platform === 'linux'

// Ein Fenstertitel; `stripVTControlCharacters` lässt einen mit Leerzeichen oder `\` stehen.
const title = new RegExp(String.raw`\u001b\][^\u0007\u001b]*(?:\u0007|\u001b\\)`, 'g')
/**
 * Was der Nutzer im Terminal liest, ohne Steuerfolgen: Das Pseudo-Terminal von Windows schreibt eigene dazu, etwa den
 * Titel mit dem Pfad des Programms.
 * @param {string} raw
 */
const shownText = (raw) => stripVTControlCharacters(raw.replace(title, ''))

/**
 * Ein eigenes Profil mit der gebündelten CLI darin; `close` räumt es weg. `tray`: Schließen legt ein Fenster in den
 * Tray, wie ab Werk; ohne schließt es wirklich. `display: false`: Kern und jeder weitere Start sehen keine Anzeige,
 * auch wenn der Lauf eine hat (Linux).
 * @param {{ tray?: boolean, display?: boolean, chats?: boolean }} [options]
 */
export async function serveProfile({ tray = false, display = canOpenWindows, chats = false } = {}) {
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
  /** @type {Record<string, string>} */
  const env = {
    ...inherited,
    MINIMAP_LANGUAGE: 'de',
    ...(tray && { MINIMAP_E2E_TRAY: '1' }),
    // Wie in der App ist neben Claude immer ein Anbieter dabei, der auch ohne sein Programm antwortet.
    ...(chats && { MINIMAP_E2E_KONTEN: '1' }),
    MINIMAP_E2E_LEERER_ANBIETER: '1',
    MINIMAP_E2E_ROOT: root,
    // Die Transkripte dieses Profils, nicht die des Laufs.
    CLAUDE_CONFIG_DIR: join(root, 'claude'),
    MINIMAP_E2E_SERVE: JSON.stringify({ program, doorFile })
  }
  if (!display) for (const name of ['DISPLAY', 'WAYLAND_DISPLAY']) delete env[name]
  /** Was jeder weitere Start des Programms der App braucht; dem Kern gibt es die CLI (`core-launcher.ts`). */
  const headless = display ? [] : ['--ozone-platform=headless']
  /** @type {import('node-pty').IPty[]} */
  const terminals = []
  /** @type {import('node:child_process').ChildProcess[]} */
  const children = []

  /**
   * Legt vor dem Start ein Client-Token und den vorab erteilten Zugriff an und lässt den Endpunkt mit der App starten
   * (agenten-zugriff/34), ohne die CLI: `minimap token` erteilt höchstens „Sehen“. Danach ruft jeder Weg damit.
   * @param {'view' | 'see' | 'control'} level
   */
  async function grant(level) {
    const token = `mmc_${randomBytes(32).toString('base64url')}`
    const hash = createHash('sha256').update(token, 'utf8').digest('hex')
    const entry = { clientId: 'skript', name: 'Skript', environment: root, hash, hint: '', createdAt: 0 }
    const httpPort = await freePort()
    const access = { agentApiAccess: { [root]: { 'client:skript': level } } }
    const endpoint = { mcpEndpointAutoStart: true, mcpEndpointPort: httpPort }
    await mkdir(join(root, 'profile', 'agent-api'), { recursive: true })
    await writeFile(join(root, 'profile', 'agent-api', 'clients.json'), JSON.stringify({ version: 1, tokens: [entry] }))
    await writeFile(join(root, 'profile', 'settings.json'), JSON.stringify({ ...access, ...endpoint }))
    // Beides zieht der nächste Start in die Einstellungsschicht um (app-rahmen/133), aber nur einmal je Profil.
    for (const file of ['setting-values.json', 'folder-settings.json'])
      await rm(join(root, 'profile', file), { force: true })
    env.MINIMAP_CLIENT_TOKEN = token
    return {
      /** @param {string} tool */
      http: async (tool) => (await foreignCall(httpPort, token, tool, {}, root)).structured,
      /** Startet das Programm der App als stdio-Server `minimap`, wie ein fremder MCP-Client. @param {string} tool */
      async stdio(tool) {
        const { address } = JSON.parse(await readFile(doorFile, 'utf8'))
        const client = new Client({ name: 'e2e-skript', version: '1.0.0' })
        const args = [join(out, 'main', 'index.js'), '--minimap-mcp-server=minimap', ...headless]
        const server = { command: program.file, args, env: { ...env, MINIMAP_AGENT_DOOR: address }, cwd: root }
        await client.connect(new StdioClientTransport(server))
        try {
          return (await client.callTool({ name: tool, arguments: {} })).structuredContent
        } finally {
          await client.close()
        }
      }
    }
  }

  /**
   * Startet die App noch einmal im selben Profil, wie der Nutzer über ihr Symbol. Läuft schon ein Kern, öffnet er sein
   * Fenster, und dieser Start endet; ergibt dessen Exitcode und Fehlerausgabe. `ownDisplay`: genau dieses `DISPLAY` und
   * kein Schalter, wie beim Nutzer; `undefined` darin: Die Variable fehlt.
   * @param {{ ownDisplay?: { DISPLAY: string | undefined } }} [options]
   * @returns {Promise<{ exitCode: number | null, stderr: string }>}
   */
  function openApp({ ownDisplay } = {}) {
    const { DISPLAY: _display, ...blind } = env
    const own = ownDisplay?.DISPLAY === undefined ? blind : { ...blind, DISPLAY: ownDisplay.DISPLAY }
    const child = spawn(program.file, [join(out, 'main', 'index.js'), ...(ownDisplay ? [] : headless)], {
      env: ownDisplay ? own : env,
      stdio: ['ignore', 'ignore', 'pipe']
    })
    children.push(child)
    let stderr = ''
    child.stderr.setEncoding('utf8').on('data', (/** @type {string} */ chunk) => void (stderr += chunk))
    return new Promise((done) => child.once('close', (exitCode) => done({ exitCode, stderr })))
  }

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

  const project = join(root, 'projekt')

  /** Startet die App neben dem Kern, bis dessen Fenster offen ist, und öffnet darin eine Umgebung. */
  async function openProject() {
    await mkdir(project, { recursive: true })
    await writeFile(join(project, 'notiz.txt'), 'Notiz')
    await openApp()
    await expect.poll(() => inCore('return windows().length')).toBe(1)
    await inCore(`
      globalThis.__minimapHost.dialog.chooseFolder = async () => ${JSON.stringify(project)}
      setTimeout(() => void inWindow('window.minimap.environments.choose()').catch(() => {}), 0)`)
    // Das Fenster der Umgebung ersetzt die Startseite; erst danach gilt `inWindow` wieder einem bleibenden Fenster.
    const titles = () => inCore('return windows().map((window) => window.getTitle())')
    await expect.poll(titles).toEqual([expect.stringContaining('projekt')])
    await expect.poll(() => inPage('typeof window.minimap')).toBe('object')
  }

  const field = `document.querySelector('textarea[aria-label="Text der Datei"]')`
  /** Der Text im Editor, wie nach einer Eingabe; gespeichert wird nichts. @param {string} text */
  const typeInFile = (text) =>
    inPage(`(() => {
      ${field}.value = ${JSON.stringify(text)}
      ${field}.dispatchEvent(new Event('input', { bubbles: true }))
    })()`)
  /** Öffnet die Datei der Umgebung (`Notiz`) im Editor. */
  async function openFile() {
    const opened = () =>
      inPage(`(() => {
        const area = document.querySelector('#ribbon-explorer')
        if (area && area.getAttribute('aria-current') !== 'true') area.click()
        const rows = [...document.querySelectorAll('[role=treeitem]')]
        if (!${field}) rows.find((row) => row.textContent.includes('notiz.txt'))?.click()
        return ${field}?.value
      })()`)
    await expect.poll(opened, { timeout: 15_000, intervals: [500] }).toBe('Notiz')
  }

  /** Zeigt neben der offenen Datei eine HTML-Vorschau, die nie fertig lädt: Ihr Skript hängt. */
  async function hangFrame() {
    await writeFile(join(project, 'haengt.html'), '<p>Hängt</p><script>for (;;);</script>')
    // Rahmen und Adresse wie in HtmlView.vue; ein eigenes Feld, damit die Datei in ihrem offen bleibt.
    await inPage(`new Promise((done) => {
      window.minimap.preview.onUpdate(({ slot, preview }) => {
        if (slot !== 'p99' || !preview.frameUrl) return
        const frame = Object.assign(document.createElement('iframe'), { src: preview.frameUrl })
        frame.sandbox = 'allow-scripts allow-forms'
        document.body.append(frame)
        done()
      })
      void window.minimap.preview.show({ slot: 'p99', path: 'haengt.html' })
    })`)
    const loading = () =>
      inCore(`const [{ webContents }] = windows()
        return [webContents.isLoading(), webContents.isLoadingMainFrame()]`)
    await expect.poll(loading).toEqual([true, false])
  }

  /** Schließt das Fenster wie der Nutzer: Mit Tray (`serveProfile({ tray: true })`) liegt es danach darin. */
  const closeWindow = () => inCore('setTimeout(() => windows()[0].close(), 0)')
  const windowsShown = () => inCore('return windows().filter((window) => window.isVisible()).length')

  /**
   * Eine Umgebung mit einer Shell, in der ein Programm läuft (`warten`, fixtures/fake-shell.cjs), hinter einem Fenster
   * im Tray; das Profil braucht `tray`.
   */
  async function hiddenWork() {
    await openProject()
    await inPage(`window.minimap.shell.open({ shellId: 'arbeit', size: { cols: 80, rows: 24 } })`)
    // Eine Eingabe, bevor die Shell liest, geht verloren: tippen, bis das Programm läuft.
    const started = async () => {
      if (await workRuns()) return true
      await inPage(`window.minimap.shell.kept().then(([{ terminalId }]) =>
        window.minimap.terminal.write({ terminalId, data: 'warten\\r' }))`)
      return false
    }
    await expect.poll(started, { intervals: [500, 1_000] }).toBe(true)
    await closeWindow()
    await expect.poll(windowsShown).toBe(0)
  }

  /** Die Liste, aus der die nachgebaute CLI von Claude ihre Sessions liest; die Session gehört zur Umgebung. */
  const setSession = (/** @type {'busy' | 'idle'} */ status) =>
    writeFile(
      join(root, 'agents.json'),
      JSON.stringify([
        {
          sessionId: '0d9f7d1e-4b1c-4c53-9a53-2f0f6b8f7a11',
          id: 'a1b2c3d4',
          name: 'Laufend',
          kind: 'background',
          status,
          cwd: project,
          startedAt: Date.now()
        }
      ])
    )

  /** Die Liste der Sessions von Claude ist nicht mehr lesbar: `claude agents` scheitert. */
  const breakSessions = () => writeFile(join(root, 'agents.json'), 'kein JSON')

  /** Im Ordner der Umgebung liegt das Transkript einer früheren Session von Claude; vor `openProject`. */
  async function leaveSession() {
    const sessionId = '5b8f7d1e-4b1c-4c53-9a53-2f0f6b8f7a22'
    const folder = join(root, 'claude', 'projects', project.replace(/[^a-zA-Z0-9]/g, '-'))
    const message = { role: 'user', content: 'Früher' }
    const said = { type: 'user', uuid: '1', parentUuid: null, sessionId, cwd: project, message }
    await mkdir(folder, { recursive: true })
    await writeFile(join(folder, `${sessionId}.jsonl`), JSON.stringify({ ...said, timestamp: '2026-07-14T08:00:00Z' }))
  }
  const missingFlag = join(root, 'claude-fehlt')
  /** `claude` fehlt auf dem Rechner. */
  const removeClaude = () => writeFile(missingFlag, '')

  /**
   * Läuft das Programm in der Shell von `hiddenWork`? Nur mit seinem Namen: Solange die App die Prozesse einer Shell
   * noch nicht kennt, gilt sie ohne Namen als belegt, unter Windows nach dem Öffnen etwa 400 ms lang.
   */
  const workRuns = () =>
    inPage(`window.minimap.shell.program({ shellId: 'arbeit' }).then(({ running, command }) => running && !!command)`)

  /**
   * Ein Befehl der CLI in einem eigenen Terminal, mit dem er endet: `minimap stop` verlangt eins an der Eingabe.
   * @param {...string} args
   * @returns {Promise<{ text: string, exitCode: number }>}
   */
  function runInTerminal(...args) {
    const terminal = require('node-pty').spawn(process.execPath, [cli, ...args], { env, cols: 200, rows: 30 })
    terminals.push(terminal)
    let text = ''
    terminal.onData((/** @type {string} */ chunk) => void (text += chunk))
    return new Promise((done) =>
      terminal.onExit((/** @type {{ exitCode: number }} */ { exitCode }) => done({ text, exitCode }))
    )
  }

  /** Erste vollständige Antwort eines CLI-Stroms, danach wie bei Strg+C abbestellen. @param {...string} args */
  async function firstLine(...args) {
    const child = spawn(process.execPath, [cli, ...args], { env, stdio: 'pipe', timeout: 30000 })
    const lines = createInterface({ input: child.stdout })
    try {
      for await (const line of lines) return JSON.parse(line)
      throw Error('Der CLI-Strom endete vor der ersten Antwort')
    } finally {
      lines.close()
      child.kill('SIGINT')
    }
  }

  /** Jeder weitere Befehl der CLI ruft mit diesem Client-Token. @param {string} token */
  const callWith = (token) => void (env.MINIMAP_CLIENT_TOKEN = token)

  /** Die Prozesse mit diesem Profil, ohne ihre Hilfsprozesse. */
  async function cores() {
    const found = []
    for (const name of await readdir('/proc')) {
      if (!/^\d+$/.test(name)) continue
      const environ = await readFile(`/proc/${name}/environ`, 'utf8').catch(() => '')
      if (!environ.includes(`MINIMAP_E2E_ROOT=${root}`)) continue
      const args = (await readFile(`/proc/${name}/cmdline`, 'utf8').catch(() => '')).split('\0')
      if (args[1] === program.args[0] && !args.some((arg) => arg.startsWith('--minimap-mcp-server')))
        found.push(Number(name))
    }
    return found
  }
  /** Genau ein Kern je Profil. Gezählt wird nur unter Linux (`/proc`); sonst sagt es die Datei der Tür allein. */
  async function expectOneCore() {
    if (process.platform === 'linux') await expect.poll(cores, { timeout: 30_000 }).toHaveLength(1)
  }

  /**
   * Startet `minimap serve` im Terminal. `watched: false`: der Kern ohne die Ports, über die der Test in ihn sieht; zwei
   * Starts zugleich stritten sich sonst um sie, und einer endete daran statt an der Einzelinstanz. `folders`: je ein
   * `--folder` (agenten-zugriff/47). Ohne `menu` kann das Terminal nur Zeilen: Dann steht jeder Satz der CLI genau einmal
   * da und lässt sich zählen. Mit `menu` ist es eines wie beim Nutzer (remote-control/482).
   * @param {{ watched?: boolean, folders?: string[], menu?: boolean }} [options]
   */
  function serve({ watched = true, folders = [], menu = false } = {}) {
    const shown = { ...env, TERM: menu ? 'xterm-256color' : 'dumb' }
    const bare = JSON.stringify({ program: { ...program, args: program.args.slice(0, 1) }, doorFile })
    const terminal = require('node-pty').spawn(
      process.execPath,
      [cli, 'serve', ...folders.flatMap((folder) => ['--folder', folder])],
      {
        env: watched ? shown : { ...shown, MINIMAP_E2E_SERVE: bare },
        cols: 200,
        rows: 30
      }
    )
    terminals.push(terminal)
    let text = ''
    terminal.onData((/** @type {string} */ chunk) => void (text += chunk))
    /** @type {{ exitCode?: number }} */
    const ended = {}
    terminal.onExit((/** @type {{ exitCode: number }} */ { exitCode }) => void (ended.exitCode = exitCode))
    return {
      text: () => shownText(text),
      exitCode: () => ended.exitCode,
      /**
       * Läuft die CLI noch? Nach `close` gilt nur das: Unter Windows meldet node-pty ein Ende erst, wenn seine Leitung
       * zugeht, und die schließt es dabei selbst (testarchitektur/114).
       */
      runs: () => alive(terminal.pid),
      interrupt: () => terminal.write('\x03'),
      /** Tasten im Terminal; `\r` ist Enter. @param {string} keys */
      type: (keys) => terminal.write(keys),
      /** Beendet die Eingabe: Strg+D, unter Windows Strg+Z und Enter. */
      endInput: () => terminal.write(process.platform === 'win32' ? '\x1a\r' : '\x04'),
      /** Ein Signal an den Kern selbst, wie `kill` oder `systemctl stop`. @param {NodeJS.Signals} name */
      signalCore: async (name) => void process.kill(await inCore('return process.pid'), name),
      /** Schließt das Terminal samt der CLI darin, wie der Nutzer das Fenster des Terminals. */
      close: () => terminal.kill(),
      /** Das Ende der CLI ohne jeden Abbau, wie nach einem Absturz. */
      kill: () => process.kill(terminal.pid, 'SIGKILL')
    }
  }

  /** Startet `minimap serve` ohne Terminal: Eingabe und Ausgabe sind Pipes. */
  function servePiped() {
    const child = spawn(process.execPath, [cli, 'serve'], { env, stdio: 'pipe' })
    children.push(child)
    let text = ''
    for (const stream of [child.stdout, child.stderr])
      stream.setEncoding('utf8').on('data', (/** @type {string} */ chunk) => void (text += chunk))
    return { text: () => text, type: (/** @type {string} */ keys) => void child.stdin.write(keys) }
  }

  return {
    run,
    runInTerminal,
    firstLine,
    serve,
    servePiped,
    grant,
    callWith,
    root,
    openApp,
    openProject,
    closeWindow,
    windowsShown,
    openFile,
    typeInFile,
    fileText: () => inPage(`${field}.value`),
    hangFrame,
    setSession,
    breakSessions,
    leaveSession,
    removeClaude,
    inCore,
    inPage,
    hiddenWork,
    workRuns,
    doorOpen: () => existsSync(doorFile),
    /** Was in der Datei der Tür steht: Ein zweiter Kern schriebe eine andere Adresse. */
    door: () => readFile(doorFile, 'utf8'),
    /** Legt eine Datei der Tür an, wie sie nach einem Absturz liegen bleibt. @param {object} content */
    async leaveDoor(content) {
      await mkdir(join(root, 'profile', 'agent-api'), { recursive: true })
      await writeFile(doorFile, JSON.stringify(content))
    },
    expectOneCore,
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
      for (const child of children) child.kill('SIGKILL')
      await rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 })
    }
  }
}
