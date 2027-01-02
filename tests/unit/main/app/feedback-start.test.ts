/** Die Einstiege und der Weg vom geöffneten Fenster bis zum Aufruf der GitHub-CLI. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import * as v from 'valibot'
import { afterEach, beforeEach, expect, it, onTestFinished, vi } from 'vitest'
import type { AppParts } from '@src/main/app/app-parts'
import type { runGh } from '@src/main/adapters/github-cli/command'
import { APP_PAGE_URL } from '@src/main/adapters/electron/app-protocol'
import { issuesPath } from '@src/main/adapters/github-cli/feedback-process'
import { app } from '@src/shared/contract/app'
import { feedback } from '@src/shared/contract/feedback'
import { refOf } from '@src/shared/feedback'
import { devArgs } from '@scripts/lib/live-app.mjs'
import { directProvider } from '@tests/fakes/direct-provider'
import { deferred } from '@tests/support/deferred'
import { asContents, type FakeWebContents, type FakeWindow } from '../../fake-window'
import { author, fields, issue, valueOf } from '../agent-api/feedback.testutil'
import { fakeShell, parts, run, settle, useComposeFolder } from './compose-fakes'
// Die großen, passiven Module vor den Fallfristen laden. Nur der jeweilige Einstieg startet den Zusammenbau.
import '@src/main/app/compose'
import '@src/main/app/host-parts'

const electron = vi.hoisted(() => ({
  created: [] as FakeWindow[],
  options: [] as unknown[],
  focused: undefined as unknown,
  zoomFactor: 1,
  openExternal: vi.fn(),
  app: {
    isPackaged: false,
    isReady: vi.fn(() => true),
    getAppPath: vi.fn(() => ''),
    getPath: vi.fn((_name: string) => ''),
    getVersion: vi.fn(() => '1.0.0'),
    setPath: vi.fn(),
    commandLine: { getSwitchValue: vi.fn(() => '') }
  },
  protocol: { registerSchemesAsPrivileged: vi.fn(), handle: vi.fn() }
}))
interface InvokeEvent {
  sender: FakeWebContents
  senderFrame: { url: string }
}

const handlers = vi.hoisted(() => new Map<string, (event: InvokeEvent, input: unknown) => unknown>())
vi.mock('electron', async () => ({
  ...Object.fromEntries(['clipboard', 'dialog', 'Menu', 'net', 'safeStorage', 'session'].map((name) => [name, {}])),
  ...(await import('../windows/windows.testutil')).electronModule(electron),
  dialog: { showErrorBox: vi.fn() },
  ipcMain: {
    handle: (channel: string, handler: (event: InvokeEvent, input: unknown) => unknown) =>
      handlers.set(channel, handler),
    removeHandler: (channel: string) => handlers.delete(channel),
    on: (channel: string, handler: (event: InvokeEvent, input: unknown) => void) => handlers.set(channel, handler),
    removeListener: vi.fn()
  }
}))

const cli = vi.hoisted(() => vi.fn<typeof runGh>())
vi.mock('@src/main/adapters/github-cli/command', async (original) => ({ ...(await original<object>()), runGh: cli }))

const boot = vi.hoisted(() => ({
  feedback: undefined as AppParts['github']['feedback'] | undefined,
  channel: { say: vi.fn(), onLine: vi.fn(), onEnd: vi.fn(), onSignal: vi.fn() }
}))
let shell: ReturnType<typeof fakeShell>

vi.mock('@src/main/app/host-parts', async (original) => {
  const actual = await original<typeof import('@src/main/app/host-parts')>()
  return {
    ...actual,
    get hostShell() {
      return {
        ...shell.shell,
        info: actual.hostShell.info,
        ipc: actual.hostShell.ipc,
        canShowWindows: actual.hostShell.canShowWindows
      }
    },
    hostParts(...args: Parameters<typeof actual.hostParts>): AppParts {
      const host = actual.hostParts(...args)
      const isolated = parts(host.platform.id)
      boot.feedback = host.github.feedback
      return {
        ...isolated,
        windows: host.windows,
        github: { ...isolated.github, feedback: boot.feedback },
        directTerminal: () => directProvider(false).terminal
      }
    }
  }
})

vi.mock('@src/main/adapters/core-channel', () => ({ processCoreChannel: () => boot.channel }))

function disposableCompose() {
  vi.doMock('@src/main/app/compose', async (original) => {
    const actual = await original<typeof import('@src/main/app/compose')>()
    return {
      ...actual,
      compose(...args: Parameters<typeof actual.compose>) {
        const app = actual.compose(...args)
        onTestFinished(() => app.dispose())
        return app
      }
    }
  })
}

useComposeFolder()
beforeEach(async () => {
  vi.resetModules()
  disposableCompose()
  // Der Einstieg läuft je Fall neu. Zusammenbau und Erweiterungen müssen dabei dieselben Modulinstanzen nutzen.
  await import('@src/main/app/compose')
  vi.stubEnv('MINIMAP_E2E_ROOT', run.folder)
  vi.stubEnv('MINIMAP_E2E_IMPACT', undefined)
  vi.stubEnv('MINIMAP_E2E_BACKGROUND', undefined)
  vi.stubEnv('MINIMAP_E2E_OLLAMA', undefined)
  vi.stubEnv('MINIMAP_E2E_NODE', process.execPath)
  handlers.clear()
  electron.created.length = 0
  boot.feedback = undefined
  boot.channel.say.mockClear()
  cli.mockReset()
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function runtime(packaged: boolean, args: string[] = [], display = true) {
  shell = fakeShell()
  electron.app.commandLine.getSwitchValue.mockReturnValue(display ? '' : 'headless')
  const resourcesPath = join(run.folder, 'resources')
  electron.app.isPackaged = packaged
  electron.app.getPath.mockImplementation((name) => (name === 'logs' ? join(run.folder, 'logs') : run.folder))
  vi.stubEnv('ELECTRON_RENDERER_URL', packaged ? undefined : 'http://localhost:5173')
  electron.app.getAppPath.mockReturnValue(packaged ? join(resourcesPath, 'app.asar') : run.folder)
  vi.stubEnv('DEV', !packaged)
  vi.stubGlobal(
    'process',
    Object.create(process, {
      argv: { value: [process.execPath, ...(packaged ? [] : [run.folder]), ...args] },
      defaultApp: { value: !packaged },
      resourcesPath: { value: resourcesPath },
      versions: { value: { ...process.versions, electron: '45.7.0' } }
    })
  )
}

async function draftInWindow() {
  expect(electron.created).toHaveLength(1)
  const frame = { url: process.env['ELECTRON_RENDERER_URL'] ?? APP_PAGE_URL }
  const sender = Object.assign(electron.created[0]!.webContents, { mainFrame: frame })
  const invoke = (channel: string, input?: unknown) => handlers.get(channel)?.({ sender, senderFrame: frame }, input)
  const opened = await invoke(feedback.open.channel)
  const { registration } = valueOf(v.parse(feedback.open.output, opened))
  const edit = { registration, sequence: 1, edit: { fields } }
  const saved = await invoke(feedback.save.channel, edit)
  const ref = refOf(valueOf(v.parse(feedback.save.output, saved)))
  return {
    invoke,
    preview: () => invoke(feedback.preview.channel, ref),
    publish: (token: string) => invoke(feedback.publish.channel, { ...ref, token })
  }
}

async function refusedInWindow() {
  const { preview } = await draftInWindow()
  const response = await preview()
  expect(cli).not.toHaveBeenCalled()
  const closed = { reason: 'feedback-package-required' }
  await expect(boot.feedback?.account()).resolves.toEqual(closed)
  expect(response).toEqual(closed)
}

function githubReplies() {
  const user = JSON.stringify(author)
  cli
    .mockResolvedValueOnce(user)
    .mockResolvedValueOnce(`HTTP/2 200 OK\r\nDate: Tue, 29 Dec 2026 10:00:00 GMT\r\n\r\n${user}`)
    .mockResolvedValueOnce(JSON.stringify({ number: issue.number, html_url: issue.url, user: author }))
}

async function publishInWindow() {
  const { preview, publish } = await draftInWindow()
  const { token, post } = valueOf(v.parse(feedback.preview.output, await preview()))
  expect(post.author).toEqual(author)
  expect(cli).toHaveBeenCalledOnce()
  expect(await publish(token)).toMatchObject({ ok: true, value: { draft: { status: { kind: 'published', issue } } } })
  expect(cli.mock.calls.map(([args]) => args.slice(4))).toEqual([
    ['GET', 'user'],
    ['GET', 'user', '--include'],
    ['POST', issuesPath, '--input', '-']
  ])
  expect(cli.mock.lastCall?.[3]).toBe(JSON.stringify({ title: post.title, body: post.body }))
}

it('speichert im Entwicklungsstart den Entwurf und sperrt die Vorschau zum Versand', async () => {
  runtime(false)
  await import('@src/main/index')
  await settle()
  await refusedInWindow()
})

it('sperrt den Versand auch mit den Profilargumenten von npm run live', async () => {
  const [, , , , ...appArgs] = devArgs(9333, run.folder)
  expect(appArgs).toEqual([`--user-data-dir=${run.folder}`])
  runtime(false, appArgs)
  await import('@src/main/index')
  await settle()
  await refusedInWindow()
})

it('veröffentlicht im Paketfenster erst nach der bestätigten Vorschau', async () => {
  runtime(true)
  githubReplies()
  await import('@src/main/index')
  await settle()
  await publishInWindow()
  expect(cli.mock.calls.map(([, , program]) => program)).toEqual([undefined, undefined, undefined])
})

/** Eine alte Seite kann noch ihre letzten IPC-Aufrufe schicken, bis Electron die Navigation bestätigt. */
async function pendingPost() {
  runtime(true)
  await import('@src/main/index')
  await settle()
  const window = electron.created[0]!
  shell.emit('web-contents-created', {}, asContents(window.webContents))
  const { preview, publish, invoke } = await draftInWindow()
  const checked = deferred<string>()
  cli
    .mockResolvedValueOnce(JSON.stringify(author))
    .mockReturnValueOnce(checked.promise)
    .mockResolvedValueOnce(JSON.stringify({ number: issue.number, html_url: issue.url, user: author }))
  const { token } = valueOf(v.parse(feedback.preview.output, await preview()))
  const sending = publish(token)
  expect(cli).toHaveBeenCalledTimes(2)
  async function finish() {
    checked.resolve(`HTTP/2 200 OK\r\nDate: Tue, 29 Dec 2026 10:00:00 GMT\r\n\r\n${JSON.stringify(author)}`)
    const result = await sending
    expect(cli.mock.calls.map(([args]) => args[4])).toEqual(['GET', 'GET'])
    expect(result).toEqual({ reason: 'expired' })
  }
  return { window, invoke, finish, preview, publish, token }
}

function approveLeave(window: FakeWindow, invoke: Awaited<ReturnType<typeof draftInWindow>>['invoke']) {
  const asked = window.webContents.send.mock.calls.findLast(([name]) => name === app.leaveRequested.channel)
  expect(asked).toBeDefined()
  invoke(app.answerLeave.channel, { requestId: asked![1], allowed: true })
}

it('startet nach bestätigtem Fensterschluss keinen POST mehr, auch wenn die Seite noch lebt', async () => {
  const { window, invoke, finish } = await pendingPost()
  const first = { preventDefault: vi.fn() }
  const last = { preventDefault: vi.fn() }
  window.close.mockImplementation(() => {
    window.emit('close', last)
  })
  window.emit('close', first)
  expect(first.preventDefault).toHaveBeenCalledOnce()
  approveLeave(window, invoke)
  await settle()
  expect(window.close).toHaveBeenCalledOnce()
  expect(last.preventDefault).not.toHaveBeenCalled()
  await finish()
  expect(await invoke(feedback.open.channel)).toEqual({ reason: 'feedback-closed' })
  window.destroy()
  window.emit('closed')
})

it('stoppt den Versand sofort beim bestätigten Neuladen einer hängenden Seite', async () => {
  const { window, finish, invoke } = await pendingPost()
  window.webContents.emit('unresponsive')
  await settle()
  expect(window.webContents.reload).toHaveBeenCalledOnce()
  await finish()
  expect(await invoke(feedback.open.channel)).toEqual({ reason: 'feedback-closed' })
  window.webContents.emit('did-navigate')
  const opened = await invoke(feedback.open.channel)
  expect(valueOf(v.parse(feedback.open.output, opened)).drafts).toMatchObject([{ state: 'draft' }])
})

it('verwirft die Zustimmung auch wenn Electron das beschlossene Beenden später abbricht', async () => {
  const { window, invoke, finish, preview, publish, token } = await pendingPost()
  const preventDefault = vi.fn()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  try {
    shell.emit('before-quit', { preventDefault })
    expect(preventDefault).toHaveBeenCalledOnce()
    approveLeave(window, invoke)
    await vi.waitFor(() => expect(shell.spy.quit).toHaveBeenCalledOnce())
    shell.emit('before-quit', { preventDefault })
    expect(preventDefault).toHaveBeenCalledOnce()
    expect(await invoke(feedback.open.channel)).toEqual({ reason: 'feedback-closed' })
    // Ohne will-quit kehrt die App nach der Frist zu ihren offenen Fenstern zurück.
    vi.advanceTimersByTime(10_001)
    await finish()
    expect(await publish(token)).toEqual({ reason: 'expired' })
    expect(cli).toHaveBeenCalledTimes(2)
    cli.mockReset()
    githubReplies()
    const fresh = valueOf(v.parse(feedback.preview.output, await preview()))
    expect(fresh.token).not.toBe(token)
    expect(await publish(fresh.token)).toMatchObject({
      ok: true,
      value: { draft: { status: { kind: 'published', issue } } }
    })
    expect(cli.mock.calls.map(([args]) => args[4])).toEqual(['GET', 'GET', 'POST'])
  } finally {
    vi.useRealTimers()
  }
})

it('öffnet mit serve erst beim Desktop-Zweitstart ein Fenster und veröffentlicht erst dort', async () => {
  runtime(true, ['serve'])
  githubReplies()
  await import('@src/main/index')
  await vi.waitFor(() => expect(boot.channel.say).toHaveBeenCalledWith(expect.stringContaining('"event":"ready"')))
  expect(electron.created).toHaveLength(0)
  shell.emit('second-instance', 'serve')
  expect(electron.created).toHaveLength(0)
  expect(cli).not.toHaveBeenCalled()
  shell.emit('second-instance', 'app')
  await publishInWindow()
})

it('sperrt den Serve-Start des Pakets ohne Anzeige auch nach einem Desktop-Zweitstart', async () => {
  runtime(true, ['--ozone-platform=headless', 'serve'], false)
  await import('@src/main/index')
  await vi.waitFor(() => expect(boot.channel.say).toHaveBeenCalledWith(expect.stringContaining('"event":"ready"')))
  shell.emit('second-instance', 'app')
  expect(electron.created).toHaveLength(0)
  await expect(boot.feedback?.account()).resolves.toEqual({ reason: 'feedback-package-required' })
  expect(cli).not.toHaveBeenCalled()
})

it('lässt den Autopilot-Start des Pakets ohne Feedback-Zugang und ohne Fenster', async () => {
  runtime(true, ['autopilot', 'status', run.folder, '--json'])
  vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
  await import('@src/main/index')
  await vi.waitFor(() => expect(shell.spy.exit).toHaveBeenCalledExactlyOnceWith(0))
  expect(electron.created).toHaveLength(0)
  await expect(boot.feedback?.account()).resolves.toEqual({ reason: 'feedback-package-required' })
  expect(cli).not.toHaveBeenCalled()
})

it('veröffentlicht im Fake-E2E-Einstieg nur über das Ersatzprogramm', async () => {
  runtime(true)
  const profile = join(run.folder, 'feedback-cli')
  mkdirSync(profile)
  writeFileSync(join(profile, 'mode'), 'online')
  githubReplies()
  await import('@tests/e2e/build/main')
  await settle()
  await publishInWindow()
  for (const [, , program] of cli.mock.calls) {
    const selected = program?.()
    expect(selected).toMatchObject({ file: process.execPath, before: [expect.any(String), profile] })
    expect(selected && basename(selected.before[0] ?? '')).toBe('feedback-e2e.mjs')
  }
})

it('sperrt den Versand im Real-E2E-Einstieg auch bei Paketbedingungen', async () => {
  runtime(true)
  await import('@tests/e2e/build/main-real')
  await settle()
  await refusedInWindow()
})
