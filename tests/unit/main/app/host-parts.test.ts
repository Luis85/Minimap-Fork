/**
 * Die plattformabhängigen Bausteine des Zusammenbaus (`host-parts.ts`): Codex im
 * Terminal überall außer unter Windows ohne x64 (mehrere-konten/15), die DBus-Prüfung des Trays nur unter Linux
 * (app-rahmen/81), PTY und Systemmonitor mit derselben Prozessliste, eigene MCP-Server mit dem PATH der Login-Shell
 * (ollama-integration/11).
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { pathPlatform, platform as systemPlatform } from '@src/main/adapters/platform'
import { MAIN_PART } from '@src/main/ports/data-folder'
import { absolutePath } from '@src/shared/brands'
import type { HostPlatform } from '@src/main/ports/host-platform'
import type { AppFiles } from '@src/main/host'
import type { Logger } from '@src/main/ports/logger'
import { post } from '../agent-api/feedback.testutil'

const fake = vi.hoisted(() => ({
  packagedFeedback: vi.fn(() => true),
  windowMode: vi.fn(() => ''),
  feedbackAdapter: vi.fn(() => ({ account: vi.fn() })),
  appTray: vi.fn((_system: string, statusArea?: () => Promise<boolean>) => ({ statusArea })),
  watched: vi.fn(async () => true),
  unixPty: vi.fn((..._args: unknown[]) => ({ kind: 'unix' })),
  windowsPty: vi.fn((..._args: unknown[]) => ({ kind: 'windows' })),
  jobObjectAddon: vi.fn(() => '/addon.node'),
  codexTerminal: vi.fn((..._args: unknown[]) => ({ kind: 'codex' })),
  ollamaOn: vi.fn((..._args: unknown[]) => ({ kind: 'ollama' })),
  mcpClients: vi.fn((..._args: unknown[]) => ({ kind: 'mcp' }))
}))
// Electron gibt es im Test nicht; die Bausteine fassen es beim Laden nicht an.
vi.mock('electron', () => ({
  ...Object.fromEntries(
    ['clipboard', 'dialog', 'ipcMain', 'Menu', 'nativeImage', 'net', 'protocol', 'safeStorage', 'session', 'shell'].map(
      (name) => [name, {}]
    )
  ),
  app: { commandLine: { getSwitchValue: fake.windowMode } }
}))
vi.mock('@src/main/adapters/electron/feedback-package', () => ({ isPackagedFeedbackApp: fake.packagedFeedback }))
vi.mock('@src/main/adapters/github-cli/feedback', () => ({ createFeedbackGitHub: fake.feedbackAdapter }))
vi.mock('@src/main/adapters/electron/app-tray', () => ({ appTray: fake.appTray }))
vi.mock('@src/main/adapters/platform/status-notifier', () => ({ statusNotifierWatched: fake.watched }))
vi.mock('@src/main/adapters/node-pty/unix', () => ({ unixPty: fake.unixPty }))
vi.mock('@src/main/adapters/node-pty/win32/pty', () => ({
  windowsPty: fake.windowsPty,
  jobObjectAddon: fake.jobObjectAddon
}))
vi.mock('@src/main/adapters/codex/terminal', () => ({ codexTerminal: fake.codexTerminal }))

vi.mock('@src/main/adapters/ollama', () => ({ ollamaOn: fake.ollamaOn }))
vi.mock('@src/main/adapters/mcp-client', () => ({ mcpClients: fake.mcpClients }))

const { directTerminalOn, hostParts, ptyOn, settingStoresOn, systemProcessesOn, trayOn } =
  await import('@src/main/app/host-parts')
const { localAgentEnd, mcpClientsOn, ollamaParts } = await import('@src/main/app/ollama-host-parts')
const { noSystemProcesses } = await import('@src/main/adapters/node-pty/process-list')

const log = {} as Logger
const appFiles = { info: () => ({ packaged: true }), bundled: vi.fn() } as unknown as AppFiles
const platformOf = (id: HostPlatform['id']) => ({ id }) as unknown as HostPlatform

describe('Verdrahtung des öffentlichen Feedbacks', () => {
  it.each([
    ['beim regulären Desktop-Start des Pakets', 'app'],
    ['beim Paketstart mit serve für ein später geöffnetes Fenster', 'serve']
  ] as const)('hält den Zugang %s bereit', (_kind, start) => {
    fake.packagedFeedback.mockClear().mockReturnValue(true)
    fake.windowMode.mockReturnValue('')
    const adapterCount = fake.feedbackAdapter.mock.calls.length
    const { feedback } = hostParts(systemPlatform, start).github
    expect(fake.packagedFeedback).toHaveBeenCalledOnce()
    expect(fake.feedbackAdapter.mock.calls).toHaveLength(adapterCount + 1)
    expect(feedback).toBe(fake.feedbackAdapter.mock.results.at(-1)?.value)
  })

  it.each([
    ['ungepackter Desktop-Start', systemPlatform, 'app', false, ''],
    ['Desktop-Start ohne Anzeige', systemPlatform, 'app', true, 'headless'],
    ['Aufruf ohne Desktop-Freigabe', systemPlatform, undefined, true, ''],
    ['Ersatz-Plattform beim Desktop-Start', { ...systemPlatform }, 'app', true, ''],
    ['ungepackter Start mit serve', systemPlatform, 'serve', false, ''],
    ['Start mit serve ohne Anzeige', systemPlatform, 'serve', true, 'headless'],
    ['Ersatz-Plattform beim Start mit serve', { ...systemPlatform }, 'serve', true, '']
  ] as const)('schließt den Zugang bei %s', async (_kind, platform, start, packaged, windowMode) => {
    fake.packagedFeedback.mockReturnValue(packaged)
    fake.windowMode.mockReturnValue(windowMode)
    const adapterCount = fake.feedbackAdapter.mock.calls.length
    const { feedback } = hostParts(platform, start).github
    const record = vi.fn(() => true)
    const closed = { reason: 'feedback-package-required' }
    await expect(feedback.account()).resolves.toEqual(closed)
    await expect(feedback.create(post, record)).resolves.toEqual(closed)
    await expect(feedback.find(post, 0)).resolves.toEqual(closed)
    expect(record).not.toHaveBeenCalled()
    expect(fake.feedbackAdapter.mock.calls).toHaveLength(adapterCount)
  })
})

describe('Bausteine je Plattform', () => {
  it.each([
    ['win32', 'x64'],
    ['darwin', 'arm64'],
    ['linux', 'x64']
  ] as const)(
    'Codex im Terminal gibt es unter %s %s, mit den Regeln dieses Systems (mehrere-konten/15)',
    (id, arch) => {
      const settings = () => ({ enabled: true })
      const calls = {} as never
      const serverFor = () => undefined
      const { directTerminal } = directTerminalOn(platformOf(id), 'index.js', arch)
      expect(directTerminal?.(settings, calls, serverFor)).toEqual({ kind: 'codex' })
      expect(fake.codexTerminal).toHaveBeenLastCalledWith(settings, calls, id, serverFor)
    }
  )

  it('unter Windows auf anderen Prozessoren gibt es Codex im Terminal nicht', () => {
    expect(directTerminalOn(platformOf('win32'), 'index.js', 'arm64')).toEqual({})
  })

  it('fragt nur unter Linux den StatusNotifierWatcher am DBus', async () => {
    trayOn('darwin')
    expect(fake.appTray).toHaveBeenLastCalledWith('darwin', undefined)
    trayOn('win32')
    expect(fake.appTray).toHaveBeenLastCalledWith('win32', undefined)
    const tray = trayOn('linux') as unknown as { statusArea: () => Promise<boolean> }
    expect(fake.appTray).toHaveBeenLastCalledWith('linux', expect.any(Function))
    await expect(tray.statusArea()).resolves.toBe(true)
    expect(fake.watched).toHaveBeenCalledOnce()
  })

  it('Terminals laufen unter Windows im PTY-Helfer, sonst mit der geteilten Prozessliste', () => {
    const processList = vi.fn()
    expect(ptyOn('win32', processList)(log, appFiles)).toEqual({ kind: 'windows' })
    expect(fake.jobObjectAddon).toHaveBeenCalledWith({ packaged: true, bundled: appFiles.bundled })
    expect(fake.windowsPty).toHaveBeenCalledWith(log, '/addon.node')
    expect(ptyOn('linux', processList)(log, appFiles)).toEqual({ kind: 'unix' })
    expect(fake.unixPty).toHaveBeenCalledWith(log, undefined, undefined, processList)
  })

  it('der Systemmonitor liest unter Windows nichts, sonst dieselbe Prozessliste', async () => {
    expect(systemProcessesOn('win32', vi.fn())).toBe(noSystemProcesses)
    const processList = vi.fn(async () => undefined)
    await systemProcessesOn('darwin', processList).list()
    expect(processList).toHaveBeenCalledWith('recent')
  })

  const on = (id: 'linux' | 'darwin') => ({ id, runGit: vi.fn() })

  it('Ollama liest Port und Kontext je Modell bei jedem Aufruf aus den Einstellungen, ohne sie mit den Vorgaben', () => {
    const values: Record<string, unknown> = { ollamaPort: 12345, ollamaContexts: { 'qwen3:1.7b': 16384 } }
    const settings = () => ({ get: (key: string) => values[key] }) as never
    const noForeign = { tools: async () => [], end: async () => {}, dispose: async () => {} } as never
    const folder = { file: (...parts: string[]) => `/daten/${parts.join('/')}` }
    expect(ollamaParts(on('linux'), folder, settings, undefined, noForeign)).toEqual({ kind: 'ollama' })
    const [system, port, chat] = fake.ollamaOn.mock.calls.at(-1) as [
      string,
      () => number,
      { folder: string; contextLength: (model: string) => number }
    ]
    expect(system).toBe('linux')
    expect(chat.folder).toBe('/daten/ollama')
    values['ollamaPort'] = 23456
    expect(port()).toBe(23456)
    expect(chat.contextLength('qwen3:1.7b')).toBe(16384)
    expect(chat.contextLength('gemma3:1b')).toBe(8192)

    ollamaParts(on('darwin'), undefined, undefined, undefined, noForeign)
    expect(fake.ollamaOn).toHaveBeenLastCalledWith('darwin', undefined, undefined)
  })

  it('Ollama bekommt die Prompttexte der App für den Systemprompt (cli-aufrufe/21)', () => {
    const noForeign = { tools: async () => [], end: async () => {}, dispose: async () => {} } as never
    const folder = { file: (...parts: string[]) => `/daten/${parts.join('/')}` }
    const promptText = () => 'Text'
    ollamaParts(on('linux'), folder, undefined, undefined, noForeign, promptText)
    const [, , chat] = fake.ollamaOn.mock.calls.at(-1) as [string, unknown, { promptText: unknown }]
    expect(chat.promptText).toBe(promptText)
  })

  it('eigene MCP-Server bekommen unter macOS und Linux je Start den PATH der Login-Shell, unter Windows nicht', async () => {
    const shellVariables = vi.fn(async (names: readonly string[]) => ({ [names[0] ?? '']: '/opt/homebrew/bin' }))
    for (const id of ['darwin', 'linux'] as const) {
      expect(mcpClientsOn({ id, shellVariables } as never)).toEqual({ kind: 'mcp' })
      const [options] = fake.mcpClients.mock.calls.at(-1) as [{ loginPath: () => Promise<string | undefined> }]
      await expect(options.loginPath()).resolves.toBe('/opt/homebrew/bin')
      expect(shellVariables).toHaveBeenLastCalledWith(['PATH'])
    }
    shellVariables.mockClear()
    mcpClientsOn({ id: 'win32', shellVariables } as never)
    expect(fake.mcpClients).toHaveBeenLastCalledWith({})
    expect(shellVariables).not.toHaveBeenCalled()
  })

  it('beendet mit der App erst die Gespräche von Ollama, danach die eigenen MCP-Server', async () => {
    const order: string[] = []
    let closed: () => void = () => {}
    const ollama = {
      dispose: vi.fn(() => new Promise<void>((resolve) => (closed = resolve)).then(() => void order.push('ollama')))
    }
    const foreign = { dispose: vi.fn(async () => void order.push('server')) }
    localAgentEnd(ollama, foreign).dispose()
    expect(ollama.dispose).toHaveBeenCalledOnce()
    expect(foreign.dispose).not.toHaveBeenCalled()
    closed()
    await vi.waitFor(() => expect(order).toEqual(['ollama', 'server']))
  })

  it('die Speicher der Einstellungen kennen den Datenordner: dem Haupt-Teil einer Erweiterung ist er zu (erweiterungen/52)', async () => {
    const data = mkdtempSync(join(tmpdir(), 'minimap-host-parts-'))
    onTestFinished(() => rmSync(data, { recursive: true, force: true }))
    const folder = absolutePath(join(data, 'extensions', 'offen'))
    mkdirSync(join(folder, '.minimap', 'extension-settings'), { recursive: true })
    writeFileSync(join(folder, '.minimap', 'extension-settings', 'probe.json'), '{"wert":1}')
    const platform = {
      id: process.platform,
      defaultProfileDirs: () => ({ userData: join(data, 'anderswo'), sandboxes: join(data, 'sandkasten') })
    } as unknown as HostPlatform
    const file = (...parts: string[]) => absolutePath(join(data, ...parts))
    const { store } = settingStoresOn(platform, {} as never)(
      file,
      { error: vi.fn() } as unknown as Logger,
      pathPlatform
    )
    expect(await store.readProject({ folder, owner: 'probe' })).toEqual({ values: { 'probe.wert': 1 } })
    const place = { folder, owner: 'probe', viewer: MAIN_PART }
    expect(await store.readProject(place)).toEqual({ reason: 'outside' })
    expect(await store.writeProject(place, 'probe.wert', 2)).toEqual({ reason: 'outside' })
    expect(await store.readProject({ folder, owner: 'probe' })).toEqual({ values: { 'probe.wert': 1 } })
  })
})
