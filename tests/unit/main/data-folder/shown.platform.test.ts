/**
 * `view.show` und `view.capture` neben Minimaps Datenordner (agenten-zugriff/65): Eine Fläche mit etwas daraus nennt nur
 * ihre Art, und ein Fenster damit gibt kein Bild, auch wenn es erst während der Aufnahme erscheint.
 */
import { join } from 'node:path'
import * as v from 'valibot'
import { pathPlatform } from '@src/main/adapters/platform'
import { afterEach, describe, expect, it } from 'vitest'
import { accessFor, type AccessQuestion, type GrantLevel } from '@src/shared/agent-api/access'
import { holderOf, type HeldCaller } from '@src/shared/agent-api/caller'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import { MAX_SHOWN_FILES, shownFilesSchema, type ShownFiles, type ViewSubject } from '@src/shared/agent-api/view'
import { agentApiHandlers, createAgentApiGate, createContributedOperations } from '@src/main/agent-api'
import { noServices } from '@tests/fakes/agent-board'
import { windowlessCore } from '@tests/fakes/core-status'
import { fakeViewWindows, noShow } from '@tests/fakes/views'
import { fakeWindowCapture } from '@tests/fakes/window-capture'
import {
  DATA_NAME,
  dataFolderWorld,
  SECRET_NAME,
  SECRET_TEXT,
  type DataFolderWorld,
  type Situation
} from '@tests/files/data-folder-world'
import { codex, ownAgent } from '@tests/support/agent-api-example'
import { noChats } from '@tests/fakes/own-chat'

const FILE = `ordner/${SECRET_NAME}.md`
const OPEN: ViewSubject = { kind: 'file', entry: 'README.md' }
const CLEAR: ShownFiles = { entries: ['README.md'], other: false }
const LEVELS = ['view', 'see', 'control'] as const satisfies readonly GrantLevel[]

let world: DataFolderWorld | undefined
afterEach(async () => {
  await world?.dispose()
  world = undefined
})

interface Shown {
  subject: ViewSubject
  panes?: ViewSubject[]
  /** Was das Fenster vor und nach der Aufnahme nennt; `null`: Es antwortet nicht. */
  answers?: ((ShownFiles & { environment?: string | null }) | null)[]
  level?: GrantLevel
}

/** `root`: der Ordner des Boards; ohne lässt er sich nicht lesen. */
async function setup(situation: Situation, shownOf: (entry: string, context: DataFolderWorld) => Shown, root?: string) {
  world = await dataFolderWorld(situation, { [FILE]: SECRET_TEXT }, { beside: { 'README.md': 'offen' } })
  const { environment, files } = world
  const { subject, panes, answers = [CLEAR, CLEAR], level = 'control' } = shownOf(world.entry(FILE), world)
  const windows = fakeViewWindows()
  windows.views.changed(windows.open(1, environment, { focused: true }), {
    ...{ subject, included: true },
    ...(panes && { panes })
  })
  const glance = fakeWindowCapture({ 1: { width: 100, height: 50, scale: 1 } })
  const asked: boolean[] = []
  const callers: HeldCaller[] = [
    { ...codex, environment },
    { ...ownAgent, environment }
  ]
  const allowed = (question: Omit<AccessQuestion, 'records' | 'now' | 'platform'>) =>
    accessFor({
      ...question,
      records: callers.map((caller) => ({
        holder: holderOf(caller),
        environment,
        level,
        state: 'granted',
        until: 'app'
      })),
      now: 0,
      platform: pathPlatform
    })
  const contributed = createContributedOperations([])
  contributed.add({ extension: { id: 'probe', calls: ['view.show', 'view.capture'] }, handlers: {} })
  const gate = createAgentApiGate({
    operations: KERNEL_OPERATIONS,
    handlers: agentApiHandlers({
      views: windows.views,
      capture: glance.capture,
      ...noShow,
      files,
      shownFiles: {
        watchShown: () => ({
          current: () => true,
          next: async (last) => {
            asked.push(last)
            const reply = answers[last ? 1 : 0]
            return reply ? { environment, ...reply } : undefined
          }
        })
      },
      ecsModel: () => undefined,
      services: noServices,
      ...(root !== undefined && { boardRoot: async () => root }),
      autopilots: { proposals: () => undefined, nameOf: () => 'Codex' },
      chats: noChats,
      core: windowlessCore(),
      catalog: { available: () => KERNEL_OPERATIONS }
    }),
    access: { check: allowed, peek: allowed },
    contributed,
    isOpen: () => true
  })
  const answer = (operation: string, caller = callers[0]!) => gate.answer({ operation, caller, input: {} })
  /** Der Nutzer in seinem eigenen Fenster (agenten-zugriff/43), etwa für das Bild im Composer. */
  const inWindow = (operation: string) =>
    gate.forWindow.answer({ operation, caller: { kind: 'owner', environment }, input: {} })
  /** Eine Erweiterung ruft für sich selbst (agenten-zugriff/48). */
  const fromExtension = (operation: string) => gate.forExtension('probe').call(operation, {}, { environment })
  return { answer, fromExtension, inWindow, callers, shots: glance.shots, asked }
}

/** Die Kennzeichen in Fläche, Feldern und Text; die Umgebung im Verweis auf das Fenster kennt der Aufrufer schon. */
const secret = (answer: unknown) => {
  const text = JSON.stringify(answer, (key, value: unknown) => (key === 'window' || key === 'environment' ? '' : value))
  return [SECRET_NAME, SECRET_TEXT, DATA_NAME].filter((mark) => text.includes(mark))
}

const SURFACES: Readonly<Record<string, (entry: string) => ViewSubject>> = {
  Datei: (entry) => ({ kind: 'file', entry, line: 3 }),
  Diff: (entry) => ({ kind: 'diff', entry, base: 'head' }),
  'Diff einer gelöschten Datei': (entry) => ({ kind: 'diff', entry: `${entry}.weg`, base: 'head' }),
  'Ticket am Board': (ticket) => ({ kind: 'board', feature: 'bereich', ticket }),
  Review: (path) => ({ kind: 'review', path })
}

describe('view.show', () => {
  it.each(['above', 'inside', 'link', 'beside'] as const)(
    'nennt nur die Art der Fläche, Umgebung: %s',
    async (lage) => {
      for (const [name, surface] of Object.entries(SURFACES)) {
        const { answer, callers } = await setup(lage, (entry) => ({ subject: surface(entry) }))
        for (const caller of callers) {
          const told = await answer('view.show', caller)
          expect(told, name).toMatchObject({ ok: true, value: { subject: { kind: surface('').kind } } })
          expect(secret(told), name).toEqual([])
          expect(Object.keys((told as { value: { subject: object } }).value.subject), name).toEqual(['kind'])
        }
        await world?.dispose()
      }
    }
  )

  it('geteilte Ansicht: nur das gesperrte Feld verliert seinen Pfad', async () => {
    const { answer } = await setup('above', (entry) => ({ subject: OPEN, panes: [{ kind: 'file', entry }, OPEN] }))
    const told = await answer('view.show')
    expect(told).toMatchObject({ ok: true, value: { subject: OPEN, panes: [{ kind: 'file' }, OPEN] } })
    expect(secret(told)).toEqual([])
  })

  it.each(LEVELS)('mit der Stufe %s nie ein Name', async (level) => {
    const { answer } = await setup('above', (entry) => ({ level, subject: { kind: 'file', entry } }))
    for (const operation of ['view.show', 'view.capture', 'view.windows'])
      expect(secret(await answer(operation))).toEqual([])
  })

  it('ohne eine solche Fläche antwortet sie wie vorher', async () => {
    const { answer } = await setup('above', () => ({ subject: OPEN, panes: [OPEN] }))
    expect(await answer('view.show')).toMatchObject({ ok: true, value: { subject: OPEN, panes: [OPEN] } })
  })
})

/** Anders als beim Datenordner darf der Name heraus, der Inhalt im Bild nicht (agenten-zugriff/73). */
describe('Eine Fläche mit einer Datei, die Zugangsdaten enthält', () => {
  it.each<[string, Shown]>([
    ['Datei', { subject: { kind: 'file', entry: 'app/.env' } }],
    ['Diff', { subject: { kind: 'diff', entry: 'app/.env', base: 'head' } }],
    ['geteiltes Feld', { subject: OPEN, panes: [{ kind: 'file', entry: 'app/.env' }] }]
  ])('%s: view.show nennt sie, view.capture gibt kein Bild', async (_name, shown) => {
    const { answer, callers, shots } = await setup('beside', () => shown)
    for (const caller of callers) {
      expect(JSON.stringify(await answer('view.show', caller))).toContain('app/.env')
      expect(await answer('view.capture', caller)).toEqual({ reason: 'private-files-shown' })
    }
    expect(shots).toEqual([])
  })

  it('erscheint sie erst während der Aufnahme, gibt es auch kein Bild; das eigene Fenster bekommt es', async () => {
    const answers = [CLEAR, { entries: ['app/.env'], other: false }]
    const { answer, inWindow } = await setup('beside', () => ({ subject: OPEN, answers }))
    expect(await answer('view.capture')).toEqual({ reason: 'private-files-shown' })
    expect(await inWindow('view.capture')).toMatchObject({ ok: true })
  })
})

/** Ein Feature nennt die Ansicht ohne Pfad (M2-72); der Ordner des Boards macht einen daraus. */
describe('Das Board mit einem Feature aus dem Datenordner', () => {
  const inData = `${DATA_NAME}/board`
  const board = (feature: string): ViewSubject => ({ kind: 'board', feature })

  it('view.show nennt nur die Art, view.capture gibt kein Bild', async () => {
    const { answer, callers, shots } = await setup('above', () => ({ subject: board(SECRET_NAME) }), inData)
    for (const caller of callers) {
      const told = await answer('view.show', caller)
      expect(told).toMatchObject({ ok: true, value: { subject: { kind: 'board' } } })
      expect(secret(told)).toEqual([])
    }
    expect(await answer('view.capture')).toEqual({ reason: 'private-files-shown' })
    expect(shots).toEqual([])
  })

  it('auch in einem weiteren Feld, mit gekürztem Namen und ohne lesbaren Ordner', async () => {
    const pane = await setup('above', () => ({ subject: OPEN, panes: [board(SECRET_NAME)] }), inData)
    expect(await pane.answer('view.show')).toMatchObject({ value: { subject: OPEN, panes: [{ kind: 'board' }] } })
    expect(secret(await pane.answer('view.show'))).toEqual([])
    await world?.dispose()
    const long = await setup('above', () => ({ subject: board(SECRET_NAME.padEnd(200, 'x')) }), '.scratch')
    expect(secret(await long.answer('view.show'))).toEqual([])
    await world?.dispose()
    const unread = await setup('above', () => ({ subject: board(SECRET_NAME) }))
    expect(secret(await unread.answer('view.show'))).toEqual([])
  })

  it('ein Feature daneben bleibt, wie es ist', async () => {
    const { answer } = await setup('above', () => ({ subject: board('bereich') }), '.scratch')
    expect(await answer('view.show')).toMatchObject({ ok: true, value: { subject: board('bereich') } })
    expect(await answer('view.capture')).toMatchObject({ ok: true })
  })

  it('ein Epic aus einer gesperrten Konfiguration', async () => {
    const epic: ViewSubject = { kind: 'features', epic: SECRET_NAME }
    const { answer } = await setup('inside', () => ({ subject: epic }))
    expect(secret(await answer('view.show'))).toEqual([])
    expect(await answer('view.capture')).toEqual({ reason: 'private-files-shown' })
    await world?.dispose()
    const open = await setup('above', () => ({ subject: epic }))
    expect(await open.answer('view.show')).toMatchObject({ value: { subject: epic } })
  })
})

describe('Eine Erweiterung', () => {
  it('sieht so wenig wie ein Agent, obwohl auch sie keinen Halter hat (agenten-zugriff/48)', async () => {
    const { fromExtension, shots } = await setup('above', (entry) => ({ subject: { kind: 'file', entry } }))
    const told = await fromExtension('view.show')
    expect(told).toMatchObject({ ok: true, value: { subject: { kind: 'file' } } })
    expect(secret(told)).toEqual([])
    expect(await fromExtension('view.capture')).toEqual({ reason: 'private-files-shown' })
    expect(shots).toEqual([])
    await world?.dispose()
    const open = await setup('above', () => ({ subject: OPEN }))
    expect(await open.fromExtension('view.capture')).toMatchObject({ ok: true })
  })
})

describe('view.capture', () => {
  const refused = { reason: 'private-files-shown' }

  it.each(Object.entries(SURFACES))('gibt kein Bild von: %s', async (_name, surface) => {
    for (const situation of ['above', 'inside', 'link'] as const) {
      const { answer, shots } = await setup(situation, (entry) => ({ subject: surface(entry) }))
      expect(await answer('view.capture')).toEqual(refused)
      expect(shots).toEqual([])
      await world?.dispose()
    }
  })

  it('auch nicht von einem Feld der geteilten Ansicht', async () => {
    const { answer, shots } = await setup('above', (entry) => ({ subject: OPEN, panes: [{ kind: 'file', entry }] }))
    expect(await answer('view.capture')).toEqual(refused)
    expect(shots).toEqual([])
  })

  it('auch nicht vom Explorer, dessen Zeilen nur das Fenster kennt', async () => {
    const { answer, shots } = await setup('above', (entry) => ({
      subject: OPEN,
      answers: [{ entries: ['README.md', entry], other: false }]
    }))
    expect(await answer('view.capture')).toEqual(refused)
    expect(shots).toEqual([])
  })

  it('erscheint die Fläche zwischen Anfrage und Aufnahme, geht das Bild nicht hinaus', async () => {
    const { answer, shots, asked } = await setup('above', (entry) => ({
      subject: OPEN,
      answers: [CLEAR, { entries: ['README.md', entry], other: false }]
    }))
    expect(await answer('view.capture')).toEqual(refused)
    expect(shots).toEqual([1])
    expect(asked).toEqual([false, true])
  })

  it('Suche und Dialoge zählen, wo der Datenordner in der Umgebung liegt, sonst nicht', async () => {
    const other = [
      { entries: [], other: true },
      { entries: [], other: true }
    ]
    const above = await setup('above', () => ({ subject: OPEN, answers: other }))
    expect(await above.answer('view.capture')).toEqual(refused)
    await world?.dispose()
    const beside = await setup('beside', () => ({ subject: OPEN, answers: other }))
    expect(await beside.answer('view.capture')).toMatchObject({ ok: true })
  })

  it('prüft trotz freiem Arbeitsordner des Begleiters auch die Umgebung des Chats', async () => {
    const { answer, shots } = await setup('above', (_, { root }) => ({
      subject: OPEN,
      answers: [{ entries: [], other: true, companionRoots: [join(root, 'anderswo')] }]
    }))
    expect(await answer('view.capture')).toEqual(refused)
    expect(shots).toEqual([])
  })

  it('prüft alle Arbeitsordner auch bei einem nur kurz erschienenen Begleiter', async () => {
    const { answer, shots, asked } = await setup('beside', (_, { root, environment }) => ({
      subject: OPEN,
      answers: [CLEAR, { entries: [], other: true, companionRoots: [environment, root] }]
    }))
    expect(await answer('view.capture')).toEqual(refused)
    expect(shots).toEqual([1])
    expect(asked).toEqual([false, true])
  })

  it('verweigert auch bei einem Verweis in den Datenordner nur die Aufnahme für den Agenten', async () => {
    const { answer, inWindow, shots, asked } = await setup('beside', (_, { environment }) => ({
      subject: OPEN,
      answers: [{ entries: [], other: true, companionRoots: [join(environment, 'ordner')] }, CLEAR]
    }))
    expect(await answer('view.capture')).toEqual(refused)
    expect(shots).toEqual([])
    expect(await inWindow('view.capture')).toMatchObject({ ok: true, images: [{}] })
    expect(asked).toEqual([false, false, true])
  })

  it.each([{ roots: null }, { roots: [] }, { roots: [''] }, { roots: ['relativ'] }])(
    'lehnt unklare Begleiterordner ab (%j)',
    async ({ roots }) => {
      const { answer, shots } = await setup('beside', () => ({
        subject: OPEN,
        answers: [{ entries: [], other: true, companionRoots: roots }]
      }))
      expect(await answer('view.capture')).toEqual(refused)
      expect(shots).toEqual([])
    }
  )

  it('erlaubt die Aufnahme mit einem Begleiter in einem anderen freien Arbeitsordner', async () => {
    const { answer } = await setup('beside', (_, { root }) => {
      const shown = { entries: [], other: true, companionRoots: [join(root, 'anderswo')] }
      return { subject: OPEN, answers: [shown, shown] }
    })
    expect(await answer('view.capture')).toMatchObject({ ok: true })
  })

  it.each([
    { before: true, environment: '/fremd' },
    { before: false, environment: '/fremd' },
    { before: false, environment: null }
  ])('gibt bei abweichender oder wechselnder Umgebung kein Bild aus (%j)', async ({ before, environment }) => {
    const changed = { ...CLEAR, environment }
    const { answer, shots, inWindow, asked } = await setup('beside', () => ({
      subject: OPEN,
      answers: before ? [changed] : [CLEAR, changed]
    }))
    expect(await answer('view.capture')).toEqual({ reason: 'capture-failed' })
    expect(shots).toEqual(before ? [] : [1])
    expect(await inWindow('view.capture')).toEqual({ reason: 'capture-failed' })
    expect(asked).toEqual(before ? [false, false] : [false, true, false, true])
    expect(shots).toEqual(before ? [] : [1, 1])
  })

  it('verlangt eine Umgebung oder eine ausdrückliche Unsicherheit am Eingang', () => {
    expect(v.is(shownFilesSchema, CLEAR)).toBe(false)
    expect(v.is(shownFilesSchema, { ...CLEAR, environment: '' })).toBe(false)
    expect(v.is(shownFilesSchema, { ...CLEAR, environment: null })).toBe(true)
  })

  it('begrenzt auch die Liste der Arbeitsordner am Eingang', () => {
    const companionRoots = Array.from({ length: MAX_SHOWN_FILES }, (_, i) => String(i))
    expect(v.is(shownFilesSchema, { ...CLEAR, environment: '/repo', companionRoots })).toBe(true)
    expect(
      v.is(shownFilesSchema, { ...CLEAR, environment: '/repo', companionRoots: [...companionRoots, 'mehr'] })
    ).toBe(false)
    expect(v.is(shownFilesSchema, { ...CLEAR, environment: '/repo', companionRoots: null })).toBe(true)
  })

  it('antwortet das Fenster nicht, gibt es kein Bild', async () => {
    for (const answers of [[null], [CLEAR, null]]) {
      const { answer, inWindow } = await setup('above', () => ({ subject: OPEN, answers }))
      expect(await answer('view.capture')).toEqual({ reason: 'capture-failed' })
      expect(await inWindow('view.capture')).toEqual({ reason: 'capture-failed' })
      await world?.dispose()
    }
  })

  it('ohne eine solche Fläche gibt es das Bild wie vorher', async () => {
    const { answer } = await setup('above', () => ({ subject: OPEN }))
    expect(await answer('view.capture')).toMatchObject({ ok: true, value: { subject: OPEN }, images: [{}] })
  })
})

it('der Nutzer sieht im eigenen Fenster den Datenordner, seine Seite wird zweimal gefragt (agenten-zugriff/43)', async () => {
  const { inWindow, asked } = await setup('above', (entry) => ({ subject: { kind: 'file', entry } }))
  expect(secret(await inWindow('view.show'))).not.toEqual([])
  expect(await inWindow('view.capture')).toMatchObject({ ok: true, images: [{}] })
  expect(asked).toEqual([false, true])
})
