/**
 * Dev-Browser und Prüftab des Servers „studio“ in den Welten der Probe (agenten-zugriff/65): das echte Werkzeug des
 * Studios mit seinen echten Quellen über Dateien der Welt. Nachgebaut sind nur Pipe, Fenster und Browser; die Seite im
 * Browser zeigt, was in der geladenen Datei steht.
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { vi } from 'vitest'
import { jsonStudio } from '../../src/main/adapters/app-data/studio-profile'
import { createGuestTabs } from '../../src/main/chat-preview'
import { browserTabsOf } from '../../src/main/ipc/plugins/design-studio/sources'
import { createAppStudioTool } from '../../src/main/ipc/plugins/design-studio/tool'
import { createConnectionScopes } from '../../src/main/page/connection-scope'
import { agentView } from '../../src/main/ports/data-folder'
import type { EnvironmentFiles } from '../../src/main/ports/environment-files'
import { noteText } from '../../src/main/studio/note-file'
import type { AbsolutePath, EntryPath } from '../../src/shared/brands'
import type { TabSource } from '../../src/shared/browser'
import { studioDev } from '../../src/shared/contract/studio-dev'
import type { CheckTool } from '../../src/shared/studio/check-tab'
import type { DevTool } from '../../src/shared/studio/dev-browser'
import { asObject } from '../../src/shared/util/as-object'
import { memoryAppData } from '../fakes/app-data'
import { fakeBrowserHost, type FakeBrowserHost } from '../fakes/browser-host'
import { fakeCaptureStore } from '../fakes/capture-store'
import { CHECK_FIELDS, PROTO } from '../fakes/check-stack'
import { fakePage } from '../fakes/connection'
import { fakeFileWatcher } from '../fakes/file-watcher'
import { fakeLocalToolHost } from '../fakes/local-tool-host'
import { sid } from '../fakes/session-id'
import type { ProbeEntry } from './data-folder-probe'
import { SECRET_NAME, SECRET_TEXT, type DataFolderWorld } from './data-folder-world'

const session = sid('11111111-1111-4111-8111-111111111111')
const DEV: TabSource = { kind: 'url', origin: 'http://localhost:5173', route: '/kunden' }

/** Die Seite im Prüftab: Ihr Knopf heißt, wie die geladene Datei sagt. */
async function showPage(host: FakeBrowserHost, root: AbsolutePath, source: TabSource): Promise<void> {
  const name = source.kind === 'file' ? await readFile(join(root, source.path), 'utf8') : 'Speichern'
  host.setPage(CHECK_FIELDS.map((element) => (element.backendNodeId === 1 ? { ...element, name } : element)))
}

/** Das Studio über Dateien der Welt, mit einer Session, die ihr Token eingelöst hat und der `PROTO` gehört. */
export async function studioOver({
  environment,
  files: given
}: {
  environment: AbsolutePath
  files: EnvironmentFiles
}) {
  // So bekommt das Studio seine Dateien (`forAgents`).
  const files = agentView(given)
  const page = fakePage(1)
  const opened = { page, environment: { path: environment, name: 'welt' } }
  const registry = {
    environmentPages: () => [opened],
    focusedPage: () => page,
    environmentOf: () => opened.environment
  }
  const sessions = { environmentSessions: async () => [] }
  const studioProfile = jsonStudio(memoryAppData().appData)
  studioProfile.assignments.assign(environment, PROTO, session)
  const host = fakeBrowserHost()
  const { scopeOf } = createConnectionScopes(vi.fn())
  const log = { error: vi.fn() }
  let registered: Parameters<Parameters<typeof browserTabsOf>[0]['guests']['register']>[0] | undefined
  browserTabsOf({
    ...{ files, studioProfile, sessions, registry },
    activeMarking: async () => undefined,
    captureStore: () => fakeCaptureStore(),
    appFiles: { file: () => environment },
    guests: { register: (next) => ((registered = next), { dispose: () => {} }) }
  })
  /** Solange der Mensch seinen Prüftab öffnet, zählt nur die Dev-Herkunft; danach fragt jeder Schritt die Quellen. */
  let byHand = false
  const browser = createGuestTabs({
    ...{ host, scopeOf, log },
    captureStore: registered!.captureStore,
    tabStore: { read: vi.fn(), save: vi.fn() },
    watcher: fakeFileWatcher(),
    resolve: async (owner, source, prototype) =>
      byHand && source.kind === 'url' ? { ...source } : registered!.resolve(owner, source, prototype)
  })
  const pipe = fakeLocalToolHost()
  const tool = createAppStudioTool({
    ...{ host: pipe, studioProfile, files, browser, scopeOf, log },
    platform: { id: process.platform },
    cli: { listAgents: async () => [] },
    windows: () => ({ sessions, registry })
  })
  // Das Fenster zeigt jede Ansicht, um die der Hauptprozess bittet.
  page.send.mockImplementation((channel, value) => {
    const { view } = asObject(value)
    if (channel === studioDev.show.channel) queueMicrotask(() => tool.devViews.shown(page, String(view), 'shown'))
  })
  const start = await tool.start(environment, environment)
  if (!start) throw new Error('kein Start')
  start.bind(session)
  const [key = ''] = pipe.configs.keys()
  const peer = pipe.connect()
  await peer.send({ id: 0, op: 'redeem', token: pipe.tokenOf(key), pid: 1, ppid: 2, cwd: environment })
  return {
    studioProfile,
    call: (name: string, input: object = {}) => peer.send({ id: 1, op: 'call', tool: name, input }),
    /** Der Mensch öffnet den Prüftab mit dieser Quelle und gibt ihn frei. */
    async checkTab(source: TabSource): Promise<void> {
      await showPage(host, environment, source)
      byHand = true
      await browser.openTab(page, { tabId: 'c1', source, check: true, prototypeId: PROTO })
      byHand = false
      browser.place(page, 'c1', { generation: 1, rect: { x: 0, y: 0, width: 390, height: 844 } })
      const approved = tool.checks.approve(page, { session, tabId: 'c1', scope: 'test' }, environment)
      if ('reason' in approved) throw new Error(approved.reason)
    }
  }
}

/** Sagt der Probe, dass ein Schritt gelang; ein gescheiterter Schritt antwortet mit `failed` im Ergebnis. */
const worked = (reply: object): string =>
  'ok' in reply && !('failed' in asObject(asObject(reply)['result'])) ? SECRET_NAME : ''

export type StudioRow = { files: 'none'; dev: object } | { files: 'rule'; probe: ProbeEntry }

const PROTOTYPE = `.minimap/studio/prototypes/${PROTO}.json`
/** Die Datei des Prototyps, den die Session öffnet. */
const prototypeFile = JSON.stringify({
  ...{ schema_version: 1, id: PROTO, name: SECRET_TEXT, created_at: '2026-12-12T10:00:00.000Z' },
  source: DEV
})
const PAGE = `seite/${SECRET_NAME}.html`

/** Ein Schritt im Prüftab, der die Seite aus dem Datenordner zeigt. */
const inCheckTab = (name: CheckTool, input: object = {}): StudioRow => ({
  files: 'rule',
  probe: {
    stored: { [PAGE]: SECRET_TEXT },
    callers: ['recipient'],
    async call(world) {
      const studio = await studioOver(world)
      await studio.checkTab({ kind: 'file', path: world.entry(PAGE) })
      // Ein Verweis (`ref`) gilt nur aus dem letzten Ausschnitt.
      if ('ref' in input) await studio.call('check_snapshot')
      const reply = await studio.call(name, input)
      return [reply, worked(reply)]
    }
  }
})

export const CHECK_TAB_ROWS: Readonly<Record<CheckTool, StudioRow>> = {
  check_snapshot: inCheckTab('check_snapshot'),
  check_expect: inCheckTab('check_expect', { kind: 'visible', name: SECRET_TEXT }),
  check_capture: inCheckTab('check_capture'),
  // Eine Route lädt nur eine Dev-Herkunft; ob sie registriert ist, steht in den Dateien der Prototypen.
  check_open: {
    files: 'rule',
    probe: {
      stored: { [PROTOTYPE]: prototypeFile },
      callers: ['recipient'],
      situations: ['inside', 'link'],
      async call(world) {
        const studio = await studioOver(world)
        await studio.checkTab(DEV)
        const reply = await studio.call('check_open', { route: '/kunden/neu' })
        return [reply, worked(reply)]
      }
    }
  },
  check_click: inCheckTab('check_click', { ref: '1:1' }),
  check_fill: inCheckTab('check_fill', { ref: '1:2', text: 'Ada' }),
  check_select: inCheckTab('check_select', { ref: '1:4', label: 'Österreich' }),
  check_scroll: inCheckTab('check_scroll', { ref: '1:2', pixels: 100 }),
  dev_resize: inCheckTab('dev_resize', { width: 800 }),
  dev_refresh: inCheckTab('dev_refresh')
}

const NOTE = 'an-01m9j631vryj1tbam6'
/** Eine gesendete Rückmeldung zu `PROTO`. */
const noteFile =
  noteText({
    ...{ id: NOTE, prototype: PROTO, createdAt: '2026-12-12T10:00:00.000Z', revision: 1, route: '/kunden' },
    viewport: { width: 390, height: 844 },
    review: 'open',
    area: { x: 0, y: 0, width: 10, height: 10 },
    comment: SECRET_TEXT
  }) ?? ''

/** Die Dateien, in denen nur der Prototyp nicht gesperrt ist: Ohne offene Ansicht käme `dev_feedback` nicht zu den Notizen. */
function withOpenPrototype({ files }: DataFolderWorld): EnvironmentFiles {
  const view = agentView(files)
  return {
    ...view,
    dataFolder: undefined,
    readText: (environment: AbsolutePath, entry: EntryPath, options) =>
      (entry === PROTOTYPE ? files : view).readText(environment, entry, options)
  }
}

export const DEV_BROWSER_ROWS: Readonly<Record<DevTool, StudioRow>> = {
  open_dev_browser: {
    files: 'rule',
    probe: {
      stored: { [PROTOTYPE]: prototypeFile },
      callers: ['recipient'],
      situations: ['inside', 'link'],
      async call(world) {
        const reply = await (await studioOver(world)).call('open_dev_browser')
        return [reply, worked(reply)]
      }
    }
  },
  dev_status: { files: 'none', dev: {} },
  dev_close: { files: 'none', dev: {} },
  dev_feedback: {
    files: 'rule',
    probe: {
      stored: { [`.minimap/studio/notes/${NOTE}.md`]: noteFile, [PROTOTYPE]: prototypeFile },
      callers: ['recipient'],
      situations: ['inside', 'link'],
      async call(world) {
        const studio = await studioOver({ environment: world.environment, files: withOpenPrototype(world) })
        studio.studioProfile.journal.put(world.environment, {
          ...{ id: 'ho-01m9j8wh4r6m9wcn36', prototype: PROTO, session, notes: [NOTE], state: 'sent' as const },
          ...{ path: `.minimap/studio/handoffs/ho-01m9j8wh4r6m9wcn36.md`, where: 'window' as const },
          updatedAt: '2026-12-12T10:00:00.000Z'
        })
        const opened = await studio.call('open_dev_browser')
        if (!worked(opened)) throw new Error('keine Ansicht')
        return studio.call('dev_feedback')
      }
    }
  }
}
