// Ticket 82: Eine Antwort geht nie still verloren, auch wenn eine Aufgabe, Vorgabe oder Lücke `constructor` oder
// `prototype` heißt. Der Agent bekommt ein neues Quiz mit einer solchen Kennung mit dem Feld zurück; ein gespeichertes
// lässt sich weiter lösen, fortsetzen, auswerten und teilen. Geprüft über Werkzeug, Speicher, Aktion und Bewertung.
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as v from 'valibot'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { createInteractionStore } from '@src/main/adapters/app-data/interaction-store'
import { createInteractionFrame } from '@src/main/interaction-frame'
import { createStoredController } from '@src/main/interaction-mcp'
import { interactions } from '@src/shared/contract/interactions'
import { eventIdFrom, interactionIdFrom, type InteractionEventId } from '@src/shared/interactions/ids'
import { openInteraction, readCreateRequest, readRevisionRequest } from '@src/shared/interactions/interaction'
import { interactionRequestSchema, type InteractionTool } from '@src/shared/interactions/mcp'
import { requestFingerprint } from '@src/shared/interactions/request-keys'
import { fakeBrowserHost } from '@tests/fakes/browser-host'
import { fakePage } from '@tests/fakes/connection'
import { fakeInteractionPackages } from '@tests/fakes/interaction-packages'
import { ok } from '../../shared/interactions/interactions.testutil'
import { sessionA } from '../interaction-mcp/harness'

type Json = Record<string, unknown>

const T0 = Date.parse('2026-12-19T10:00:00Z')
const ENV = '/projekt'
const I1 = interactionIdFrom('i1')!
const eid = (text: string): InteractionEventId => eventIdFrom(text)!
const caller = { environmentId: ENV, principal: 'claude', sessionId: sessionA, runId: 'run-1' }
const owner = { environmentId: ENV, principal: 'claude', sessionId: sessionA }
const page = fakePage(1)

const folders: string[] = []
afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true })
})

/** Leere App-Daten; jeder Speicher darüber liest die Datei neu, wie nach einem Neustart. */
function appFolder(): string {
  const folder = mkdtempSync(join(tmpdir(), 'minimap-quiz-ids-'))
  folders.push(folder)
  return folder
}

function storeIn(folder: string) {
  const log = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }
  return createInteractionStore(
    createAppData((file) => join(folder, file), log),
    () => T0
  )
}

/** Jeder Name, den ein Objekt erbt, dazu `prototype`: Valibot lässt einen Teil davon in einem Record fallen. */
const SPECIAL = [...Object.getOwnPropertyNames(Object.prototype), 'prototype']

const options = [
  { id: 'x', label: 'X' },
  { id: 'y', label: 'Y' }
]
const partial = { perCorrect: 1, perWrong: 0, rounding: 'down', minPercent: 0, maxPercent: 100 }
const region = { y: 0, width: 100, height: 100 }

/** Je Aufgabenart eine Aufgabe namens `id` mit ihrer richtigen Antwort. */
const TASKS: Readonly<Record<string, (id: string) => { item: Json; right: unknown }>> = {
  single: (id) => ({ item: { id, question: 'Welche?', options, correct: ['x'] }, right: 'x' }),
  multiple: (id) => ({ item: { id, kind: 'multiple', question: 'Welche?', options, correct: ['x'] }, right: ['x'] }),
  true_false: (id) => ({ item: { id, question: 'Wahr?', correct: true }, right: true }),
  short_text: (id) => ({ item: { id, kind: 'short_text', question: 'Kürzel?', accepted: ['MCP'] }, right: 'MCP' }),
  number: (id) => ({ item: { id, kind: 'number', question: 'Wie viele?', value: '2', units: ['s'] }, right: '2 s' }),
  matching: (id) => ({
    item: {
      id,
      kind: 'matching',
      question: 'Zuordnen',
      prompts: [
        { id: 'p1', label: 'Eins', match: 'x' },
        { id: 'p2', label: 'Zwei', match: 'y' }
      ],
      options
    },
    right: { p1: 'x', p2: 'y' }
  }),
  ordering: (id) => ({
    item: { id, kind: 'ordering', question: 'Ordnen', options, correct: ['y', 'x'] },
    right: ['y', 'x']
  }),
  cloze: (id) => ({
    item: { id, kind: 'cloze', question: 'Ergänze', text: '[[g]]', gaps: [{ id: 'g', accepted: ['x'] }] },
    right: { g: 'x' }
  }),
  hotspot: (id) => ({
    item: {
      id,
      kind: 'hotspot',
      question: 'Markiere',
      image: { path: 'bild.svg', alt: 'Bild' },
      regions: [
        { id: 'r1', label: 'Links', x: 0, ...region },
        { id: 'r2', label: 'Rechts', x: 500, ...region }
      ],
      correct: ['r1']
    },
    right: ['r1']
  })
}

/** Eine Vorgabe oder Lücke namens `id`, neben einer gewöhnlichen; Teilpunkte zeigen eine verlorene Hälfte. */
const PARTS: Readonly<Record<string, (id: string) => { item: Json; right: Record<string, string>; path: string }>> = {
  prompt: (id) => ({
    item: {
      ...TASKS['matching']!('a').item,
      partial,
      prompts: [
        { id, label: 'Eins', match: 'x' },
        { id: 'b', label: 'Zwei', match: 'y' }
      ]
    },
    right: { [id]: 'x', b: 'y' },
    path: '/content/items/0/prompts/0/id'
  }),
  gap: (id) => ({
    item: {
      id: 'a',
      kind: 'cloze',
      question: 'Ergänze',
      text: `[[${id}]] und [[b]]`,
      gaps: [
        { id, accepted: ['x'] },
        { id: 'b', accepted: ['y'] }
      ],
      partial
    },
    right: { [id]: 'x', b: 'y' },
    path: '/content/items/0/gaps/0/id'
  })
}

/** Jede Kennung, die Schlüssel einer Antwort wird: Aufgaben aller Arten, Vorgaben und Lücken. */
const PLACES = [
  ...Object.entries(TASKS).map(([name, make]) => [
    `Aufgabe ${name}`,
    (id: string) => ({ ...make(id), taskId: id, path: '/content/items/0/id' })
  ]),
  ...Object.entries(PARTS).map(([name, make]) => [name, (id: string) => ({ ...make(id), taskId: 'a' })])
] as [string, (id: string) => { item: Json; right: unknown; taskId: string; path: string }][]

const contentOf = (...items: Json[]) => ({ type: 'quiz', title: 'JavaScript', items })

function appOver(folder = appFolder()) {
  let events = 0
  const controller = createStoredController(
    { now: () => T0, newId: () => I1, newEventId: () => eid(`c${++events}`) },
    storeIn(folder)
  )
  const frame = createInteractionFrame({
    controller,
    host: fakeBrowserHost(),
    packages: fakeInteractionPackages(),
    newInstance: () => `g${++events}`
  })
  const call = (tool: InteractionTool, input: Json) =>
    controller.call(caller, v.parse(interactionRequestSchema, { tool, input }), new AbortController().signal)
  /** Eine Aktion auf dem Weg des Fensters: durch das Schema des Vertrags in den Rahmen. */
  const act = (action: unknown, version = 1) => {
    const input = v.parse(interactions.quiz.input, { interactionId: 'i1', version, action })
    return frame.quiz(page, I1, input)
  }
  const result = () => frame.items(ENV)[0]?.quizRun?.result
  // Wie die Oberfläche: Erst die Liste lädt die Umgebung aus dem Speicher.
  frame.items(ENV)
  return { controller, frame, call, act, result }
}

/** Ein Quiz und seine Antworten, wie eine frühere Fassung von Minimap sie ohne Einwand in die Datei schrieb. */
async function stored(content: Json, attempt?: Json) {
  const folder = appFolder()
  const harmless = contentOf({ id: 'a', question: 'Wahr?', correct: true })
  const opened = openInteraction(I1, owner, ok(readCreateRequest({ requestKey: 'q-1', content: harmless })))
  const view = { branches: { active: {}, inactive: {} } }
  expect(storeIn(folder).save(ENV, { interaction: opened, view, base: 0 })).not.toHaveProperty('reason')
  const [name = ''] = readdirSync(folder)
  const file = join(folder, name)
  const raw: unknown = JSON.parse(readFileSync(file, 'utf8'), (key, value: unknown) => {
    if (key === 'content') return content
    return key === 'view' ? { ...view, ...(attempt && { attempt }) } : value
  })
  writeFileSync(file, JSON.stringify(raw))
  const app = appOver(folder)
  expect(await app.frame.open(page, I1)).not.toHaveProperty('reason')
  return { ...app, folder }
}

describe('Quiz mit Kennungen wie constructor: neue Fassungen (82)', () => {
  it.each(PLACES)('%s: jede Kennung wird mit ihrem Feld abgewiesen oder ihre Antwort zählt', async (_name, make) => {
    for (const id of [...SPECIAL, 'gewoehnlich']) {
      const { item, right, taskId, path } = make(id)
      const app = appOver()
      const made = await app.call('create_interaction', { requestKey: 'q-1', content: contentOf(item) })
      if (id !== 'gewoehnlich') {
        expect(made, id).toMatchObject({ reason: 'invalid_input', path })
        continue
      }
      expect(made).not.toHaveProperty('reason')
      await app.frame.open(page, I1)
      app.act({ type: 'start', mode: 'test' })
      app.act({ type: 'answer', taskId, value: right })
      app.act({ type: 'submit' })
      expect(app.result()?.tasks).toMatchObject([{ taskId, status: 'correct' }])
    }
  })

  it('weist auch eine neue Fassung ab, als ganzer Inhalt und als Teilersetzung', async () => {
    const app = appOver()
    const { item } = PARTS['gap']!('c')
    await app.call('create_interaction', { requestKey: 'q-1', content: contentOf(item) })
    const base = { interactionId: 'i1', baseVersion: 1 }
    const refused = { reason: 'invalid_input', path: '/content/items/0/gaps/0/id', rule: 'invalid_value' }
    const bad = PARTS['gap']!('constructor').item
    expect(await app.call('update_interaction', { requestKey: 'q-2', ...base, content: contentOf(bad) })).toMatchObject(
      refused
    )
    const sections = [{ sectionId: 'a', content: bad }]
    expect(await app.call('update_interaction', { requestKey: 'q-3', ...base, sections })).toMatchObject(refused)
  })

  it('lässt solche Namen als Option zu: Sie sind Werte, nie Schlüssel einer Antwort', async () => {
    const named = [
      { id: 'constructor', label: 'X' },
      { id: 'prototype', label: 'Y' }
    ]
    const app = appOver()
    const item = { id: 'a', question: 'Welche?', options: named, correct: ['prototype'] }
    expect(await app.call('create_interaction', { requestKey: 'q-1', content: contentOf(item) })).not.toHaveProperty(
      'reason'
    )
    await app.frame.open(page, I1)
    app.act({ type: 'start', mode: 'test' })
    app.act({ type: 'answer', taskId: 'a', value: 'prototype' })
    app.act({ type: 'submit' })
    expect(app.result()).toMatchObject({ verdict: 'no_threshold', tasks: [{ status: 'correct' }] })
  })
})

describe('Gespeichertes Quiz mit Kennungen wie constructor (82)', () => {
  /** `__proto__` und Verwandte beginnen mit `_`; sie waren nie eine Kennung. */
  const once = [...SPECIAL.filter((id) => !id.startsWith('_')), 'gewoehnlich']

  it('zählt beide richtig gefüllten Lücken aus den Schritten des Tickets', async () => {
    const { item, right } = PARTS['gap']!('constructor')
    const app = await stored(contentOf(item))
    app.act({ type: 'start', mode: 'test' })
    app.act({ type: 'answer', taskId: 'a', value: right })
    app.act({ type: 'submit' })
    expect(app.controller.viewOf(I1)?.quiz?.attempts[0]?.answers).toEqual({ a: { constructor: 'x', b: 'y' } })
    expect(app.result()).toMatchObject({ score: 100, possible: 100, tasks: [{ taskId: 'a', status: 'correct' }] })
  })

  it.each(PLACES)('%s: beantworten, neu starten, fortsetzen, auswerten und teilen', async (_name, make) => {
    for (const id of once) {
      const { item, right, taskId } = make(id)
      const second = { id: 'zweite', question: 'Wahr?', correct: true }
      const app = await stored(contentOf(item, second))
      app.act({ type: 'start', mode: 'test' })
      app.act({ type: 'answer', taskId, value: right })
      app.frame.dispose()

      const again = appOver(app.folder)
      await again.frame.open(page, I1)
      expect(again.frame.items(ENV)[0]?.quizRun?.attempt?.tasks[0], id).toEqual({ taskId, answer: right })
      again.act({ type: 'answer', taskId: 'zweite', value: true })
      again.act({ type: 'submit' })
      again.frame.dispose()

      const after = appOver(app.folder)
      await after.frame.open(page, I1)
      const shown = v.parse(interactions.quiz.output, after.frame.items(ENV)[0])
      expect(shown, id).toMatchObject({
        quizRun: { result: { score: 200, tasks: [{ taskId, status: 'correct', answer: right }, {}] } }
      })
      const choice = { scope: 'selected' as const, taskIds: [taskId] }
      const preview = after.frame.quizSharePreview(page, I1, { version: 1, attemptId: 'try-1', choice })
      if ('reason' in preview) throw new Error(preview.reason)
      after.frame.quizShare(page, I1, { version: 1, attemptId: 'try-1', choice, eventId: eid('s1'), ...preview })
      const got = await after.call('get_response', { interactionId: 'i1', afterSequence: 0 })
      expect(got, id).toMatchObject({
        value: { events: [{ payload: { answers: [{ itemId: taskId, answer: right }] } }] }
      })
    }
  })

  it('liest einen laufenden Versuch, den eine frühere Fassung schrieb, mit jeder Antwort', async () => {
    const content = contentOf(
      { id: 'constructor', question: 'Wahr?', correct: true },
      { id: 'prototype', question: 'Wahr?', correct: false }
    )
    const app = await stored(content)
    app.act({ type: 'start', mode: 'learn' })
    app.act({ type: 'answer', taskId: 'constructor', value: true })
    app.act({ type: 'check', taskId: 'constructor' })
    app.act({ type: 'answer', taskId: 'prototype', value: false })
    app.act({ type: 'check', taskId: 'prototype' })
    const attempt = structuredClone(app.controller.viewOf(I1)!.attempt!)
    const answers = { constructor: true, prototype: false }

    const later = await stored(content, { ...attempt, answers })
    later.act({ type: 'submit' })
    expect(later.result()).toMatchObject({ score: 200, possible: 200 })
    later.act({ type: 'restart' })
    expect(later.frame.items(ENV)[0]?.quizRun).toMatchObject({ stage: 'start', history: [{ score: 200 }] })
  })
})

describe('Wiederholter Aufruf zu einem gespeicherten Quiz mit Kennungen wie constructor (82)', () => {
  const base = { interactionId: 'i1', baseVersion: 1 }
  const refusedAt = (path: string) => ({ reason: 'invalid_input', path, rule: 'invalid_value' })

  /**
   * Ein Quiz, das eine frühere Fassung mit `id` angelegt und einmal geändert hat, samt gemerkter Schlüssel: hier mit
   * einer gewöhnlichen Kennung angelegt und in der Datei umbenannt, der Fingerabdruck zu den alten Nutzdaten.
   */
  async function repeatable(make: (id: string) => { item: Json }, id: string) {
    const folder = appFolder()
    const args = (name: string) => {
      const content = contentOf(make(name).item)
      return {
        create: { requestKey: 'q-1', content },
        update: { requestKey: 'q-2', ...base, content: { ...content, title: 'Neu' } }
      }
    }
    const before = args('platzhalter')
    const app = appOver(folder)
    expect(await app.call('create_interaction', before.create)).not.toHaveProperty('reason')
    expect(await app.call('update_interaction', before.update)).not.toHaveProperty('reason')
    app.frame.dispose()

    const renamed = (value: unknown): Json => JSON.parse(JSON.stringify(value).replaceAll('platzhalter', id)) as Json
    const prints = [ok(readCreateRequest(before.create)), ok(readRevisionRequest(before.update))]
    const [name = ''] = readdirSync(folder)
    const file = join(folder, name)
    let text = JSON.stringify(renamed(JSON.parse(readFileSync(file, 'utf8'))))
    for (const print of prints) {
      const old = requestFingerprint({ ...print })
      expect(text).toContain(old)
      text = text.replaceAll(old, requestFingerprint(renamed(print)))
    }
    writeFileSync(file, text)
    return { ...appOver(folder), ...args(id) }
  }

  it.each(PLACES)('%s: Anlage und neue Fassung geben den gespeicherten Stand', async (_name, make) => {
    for (const id of ['constructor', 'prototype', 'hasOwnProperty', 'gewoehnlich']) {
      const { call, create, update } = await repeatable(make, id)
      const state = { value: { interactionId: 'i1', version: 2, state: 'published' } }
      expect(await call('create_interaction', { ...create, waitMs: 0 }), id).toMatchObject(state)
      expect(await call('update_interaction', update), id).toMatchObject(state)
    }
  })

  it('weist dieselbe Kennung unter neuem Schlüssel, mit anderen Nutzdaten und bei fremdem Besitz weiter ab', async () => {
    const { controller, call, create, update } = await repeatable(PARTS['gap']!, 'constructor')
    const refused = refusedAt('/content/items/0/gaps/0/id')
    const other = { ...create.content, title: 'Anders' }
    expect(await call('create_interaction', { ...create, requestKey: 'q-3' })).toMatchObject(refused)
    expect(await call('create_interaction', { ...create, content: other })).toMatchObject(refused)
    expect(await call('update_interaction', { ...update, requestKey: 'q-3', baseVersion: 2 })).toMatchObject(refused)
    expect(await call('update_interaction', { ...update, content: other })).toMatchObject(refused)
    const stranger = { ...caller, principal: 'codex' }
    const request = v.parse(interactionRequestSchema, { tool: 'create_interaction', input: create })
    expect(await controller.call(stranger, request, new AbortController().signal)).toMatchObject(refused)
  })
})
