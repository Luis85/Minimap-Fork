/**
 * Ein Handler, zwei Wege, für den Import von Anforderungen (workflow-board/84): Fenster und CLI bekommen dieselbe Übersicht
 * und denselben Plan und legen dieselben Dateien an. Von draußen importiert nur der Besitzer; je Umgebung läuft ein Import.
 */
import { describe, expect, it, vi } from 'vitest'
import { listedResult } from '@src/main/agent-api/board/import-handlers'
import { routeWorkflowImport } from '@src/main/ipc/routes/workflow-import'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import type { GrantLevel } from '@src/shared/agent-api/access'
import { workflowImport } from '@src/shared/contract/workflow-import'
import type { ImportMapping } from '@src/shared/workflow/import/mapping'
import { fakePage } from '@tests/fakes/connection'
import { codex, owner, ownAgent } from '@tests/support/agent-api-example'
import { boardWriters } from '@tests/support/board-writers'
import { deferred } from '@tests/support/deferred'
import { routeHarness } from '@tests/support/route-harness'
import { readStream } from '@tests/support/stream-reader'
import { gateOfBoard, windowOperations } from '@tests/support/window-operations'

const INSIDE = '/u/docs/anforderungen'
const OUTSIDE = '/daheim/vault'
const NOTES = {
  'Welt.md': '---\ntype: Epic\n---\n\nAlles.\n',
  'Suche.md': '---\ntype: Feature\nparent: "[[Welt]]"\n---\n\nFinden.\n',
  'Feld.md': '---\ntype: PBI\nparent: "[[Suche]]"\n---\n\nEin Feld.\n',
  'Ohne.md': '---\ntype: PBI\n---\n\nAllein.\n'
}
const SOURCE = Object.fromEntries(
  [INSIDE, OUTSIDE].flatMap((folder) => Object.entries(NOTES).map(([name, text]) => [`${folder}/${name}`, text]))
)
const MAPPING: ImportMapping = {
  fields: {
    ...{ type: 'type', parent: 'parent', status: 'status', title: 'title', description: 'description' },
    ...{ order: 'order', sourceId: ['id'] }
  },
  types: { Epic: { level: 'epic' }, Feature: { level: 'feature' }, PBI: { level: 'ticket', ticketType: 'task' } },
  statuses: {}
}

/** Dieselbe Welt mit dem Dialog eines Fensters, dessen Nutzer `folder` wählt. */
async function world(
  options: { folder?: string; level?: GrantLevel; wrap?: (files: EnvironmentFiles) => EnvironmentFiles } = {}
) {
  const { folder = INSIDE, ...rest } = options
  const writers = await boardWriters({ 'README.md': 'a' }, { source: SOURCE, ...rest })
  const { services, parts } = writers
  const scopes = createConnectionScopes(() => {})
  const registry = parts.registry as never
  const page = fakePage(1)
  const route = routeHarness((router) =>
    routeWorkflowImport(router, {
      ...{ services, registry, scopes, operations: windowOperations(services, registry, scopes.scopeOf) },
      log: { error: () => {}, warn: () => {}, info: () => {}, debug: () => {} },
      system: { dialog: { chooseFolder: async () => folder } }
    })
  )
  const choose = async () => {
    const chosen = await route.call(workflowImport.choose, undefined, page)
    if ('reason' in chosen) throw new Error(chosen.reason)
    return chosen
  }
  const gate = gateOfBoard(services)
  return {
    ...{ ...writers, route, page, choose, gate },
    follow: (caller: typeof codex, input: object = { source: INSIDE, mapping: MAPPING }, signal?: AbortSignal) =>
      gate.subscribe({ operation: 'board.run-import', caller, input, folder: '/u', signal })
  }
}
type World = Awaited<ReturnType<typeof world>>

/** Jedes Element eines Imports, bis der Strom von selbst endet. */
async function wholeRun(stream: Awaited<ReturnType<World['follow']>>) {
  if ('reason' in stream) throw new Error(stream.reason)
  const all = []
  for await (const element of stream) all.push(element)
  return all
}
/** Hält jedes neue Schreiben auf, bis der Test es weiterlässt. */
function slowWrites() {
  const go = deferred<void>()
  const begun = vi.fn()
  const wrap = (files: EnvironmentFiles): EnvironmentFiles => ({
    ...files,
    async createExclusive(...given) {
      begun()
      await go.promise
      return files.createExclusive(...given)
    }
  })
  return { wrap, begun, go: () => go.resolve() }
}

describe('Fenster und CLI', () => {
  it.each([INSIDE])('dieselbe Übersicht und derselbe Plan über %s', async (source) => {
    const { route, page, choose, cli } = await world()
    const { token, name, ...shown } = await choose()
    expect(name).toBe('anforderungen')
    expect(await cli('board.open-import-source', { source })).toEqual(shown)
    expect(shown).toMatchObject({ files: 4, skipped: [], survey: { withoutType: 0 } })

    const fields = { ...MAPPING.fields, type: 'art' }
    const again = await route.call(workflowImport.survey, { token, fields }, page)
    expect(await cli('board.survey-import', { source, fields })).toEqual(again)
    expect(again).toMatchObject({ survey: { withoutType: 4 } })

    const plan = await route.call(workflowImport.preview, { token, mapping: MAPPING }, page)
    expect(await cli('board.preview-import', { source, mapping: MAPPING })).toEqual(plan)
    expect(plan).toMatchObject({ epics: { fresh: 1 }, features: 2, tickets: 2 })
  })

  it('legen dieselben Dateien an; das Fenster bekommt Fortschritt und Ergebnis wie bisher', async () => {
    const [byWindow, byCli] = [await world(), await world()]
    const { token } = await byWindow.choose()
    const shown = await byWindow.route.call(workflowImport.run, { token, mapping: MAPPING }, byWindow.page)
    const all = await wholeRun(await byCli.follow(codex))

    expect(all[0]).toMatchObject({ snapshot: { total: 4 } })
    expect(all.at(-1)).toEqual({ ended: true })
    const last = all.at(-2) as { change: { done: number; total: number; result: object } }
    expect(last.change).toMatchObject({ done: 4, total: 4, result: { failed: [], omitted: 0 } })
    expect(last.change.result).toEqual({ ...shown, omitted: 0 })
    expect(shown).toMatchObject({ epics: ['welt'], failed: [] })
    // Name und Text des Features ohne Feature kommen in der Sprache der App (#284).
    const files = Object.keys(byCli.contents()).filter((path) => path.startsWith('.scratch/'))
    expect(files).toHaveLength(4)
    expect(files.join('\n')).toContain('.scratch/ohne-feature/')
    expect(byCli.contents()).toEqual(byWindow.contents())

    const progress = byWindow.page.send.mock.calls.filter(([channel]) => channel === workflowImport.progress.channel)
    expect(progress.at(-1)?.[1]).toEqual({ token, done: 4, total: 4 })
    expect(JSON.stringify(byWindow.page.send.mock.calls)).not.toContain(INSIDE)
  })

  it('auch die CLI gibt den Strom aus und endet damit', async () => {
    const { cli, text } = await world()
    expect(await cli('board.run-import', { source: INSIDE, mapping: MAPPING })).toMatchObject({ total: 4 })
    // Die CLI im Test liest nur eine Zeile; der Import schreibt trotzdem zu Ende.
    await vi.waitFor(() => expect(text('.scratch/suche/issues/01-feld.md')).toContain('Ein Feld.'))
  })
})

describe('wer darf', () => {
  it('„Ansicht“ liest nichts, „Sehen“ zählt und plant, erst „Steuern“ importiert', async () => {
    const inputs = [
      ['board.open-import-source', { source: INSIDE }],
      ['board.survey-import', { source: INSIDE, fields: MAPPING.fields }],
      ['board.preview-import', { source: INSIDE, mapping: MAPPING }]
    ] as const
    const [viewer, reader] = [await world({ level: 'view' }), await world({ level: 'see' })]
    for (const [operation, input] of inputs) {
      expect(await viewer.cli(operation, input)).toEqual({ reason: 'access-pending' })
      expect(await reader.cli(operation, input)).not.toHaveProperty('reason')
    }
    for (const one of [viewer, reader]) {
      const before = one.contents()
      expect(await one.cli('board.run-import', { source: INSIDE, mapping: MAPPING })).toEqual({
        reason: 'access-pending'
      })
      expect(one.contents()).toEqual(before)
    }
  })

  it('einen Ordner außerhalb öffnet nur der Besitzer; jeder andere bekommt outside-scope', async () => {
    const { gate, choose, contents } = await world({ folder: OUTSIDE })
    const before = contents()
    const inputs = [
      ['board.open-import-source', {}],
      ['board.survey-import', { fields: MAPPING.fields }],
      ['board.preview-import', { mapping: MAPPING }]
    ] as const
    for (const source of [OUTSIDE, '/gibt-es-nicht', 'docs/anforderungen'])
      for (const caller of [codex, ownAgent]) {
        for (const [operation, more] of inputs)
          expect(await gate.answer({ operation, caller, input: { source, ...more }, folder: '/u' }), source).toEqual({
            reason: 'outside-scope'
          })
        const run = { operation: 'board.run-import', input: { source, mapping: MAPPING }, folder: '/u' }
        expect(await gate.subscribe({ ...run, caller })).toEqual({ reason: 'outside-scope' })
      }
    expect(contents()).toEqual(before)
    // Der Besitzer schon: im Dialog und mit demselben Aufruf.
    expect(await choose()).toMatchObject({ files: 4 })
    const input = { source: OUTSIDE, mapping: MAPPING }
    expect(
      await wholeRun(await gate.forWindow.subscribe({ operation: 'board.run-import', caller: owner, input }))
    ).toContainEqual(
      expect.objectContaining({ change: expect.objectContaining({ result: expect.anything() as unknown }) })
    )
  })

  it('ein eigener Agent von Minimap importiert aus der Umgebung wie die CLI', async () => {
    const one = await world()
    expect((await wholeRun(await one.follow(ownAgent as never))).at(-1)).toEqual({ ended: true })
    expect(one.text('.scratch/suche/spec.md')).toContain('Finden.')
  })
})

describe('ein Import je Umgebung', () => {
  it('währenddessen ist jeder zweite busy, Fenster wie CLI; danach nicht mehr', async () => {
    const { wrap, begun, go } = slowWrites()
    const one = await world({ wrap })
    const { token } = await one.choose()
    const first = wholeRun(await one.follow(codex))
    await vi.waitFor(() => expect(begun).toHaveBeenCalled())
    expect(await one.cli('board.run-import', { source: INSIDE, mapping: MAPPING })).toEqual({ reason: 'busy' })
    expect(await one.route.call(workflowImport.run, { token, mapping: MAPPING }, one.page)).toEqual({ reason: 'busy' })
    go()
    expect((await first).at(-1)).toEqual({ ended: true })
    expect(await one.route.call(workflowImport.run, { token, mapping: MAPPING }, one.page)).toMatchObject({
      created: []
    })
  })

  it('bricht der Aufrufer mitten im Schreiben ab, schreibt der Import jede Datei zu Ende', async () => {
    const { wrap, begun, go } = slowWrites()
    const [broken, whole] = [await world({ wrap }), await world()]
    const gone = new AbortController()
    const stream = await readStream((signal) => broken.follow(codex, undefined, AbortSignal.any([signal, gone.signal])))
    await vi.waitFor(() => expect(begun).toHaveBeenCalled())
    gone.abort()
    await vi.waitFor(() => expect(stream.elements.at(-1)).toEqual({ ended: true }))
    expect(await broken.cli('board.run-import', { source: INSIDE, mapping: MAPPING })).toEqual({ reason: 'busy' })
    go()
    await wholeRun(await whole.follow(codex))
    await vi.waitFor(() => expect(broken.contents()).toEqual(whole.contents()))
  })

  it('bricht er ab, bevor der Plan steht, ist nichts geschrieben', async () => {
    const reading = deferred<void>()
    const begun = vi.fn()
    const one = await world({
      wrap: (files) => ({
        ...files,
        async list(...given) {
          begun()
          await reading.promise
          return files.list(...given)
        }
      })
    })
    const before = one.contents()
    const gone = new AbortController()
    const following = one.follow(codex, undefined, gone.signal)
    await vi.waitFor(() => expect(begun).toHaveBeenCalled())
    gone.abort()
    reading.resolve()
    const ended = await following
    if (!('reason' in ended)) expect(await wholeRun(ended)).toEqual([{ ended: true }])
    // Erst wenn ein neuer Import wieder darf, ist der erste sicher vorbei.
    await vi.waitFor(async () => {
      const again = await one.gate.answer({
        ...{
          operation: 'board.preview-import',
          caller: codex,
          input: { source: INSIDE, mapping: MAPPING },
          folder: '/u'
        }
      })
      expect(again).toMatchObject({ value: { tickets: 2 } })
    })
    expect(one.contents()).toEqual(before)
  })

  it('eine Datei, die nicht geht, steht mit Grund im Ergebnis; die übrigen entstehen ganz', async () => {
    const one = await world({
      wrap: (files) => ({
        ...files,
        createExclusive: async (...given) =>
          given[1].endsWith('01-feld.md') ? { reason: 'no-space' } : files.createExclusive(...given)
      })
    })
    const all = await wholeRun(await one.follow(codex))
    expect(all.at(-2)).toMatchObject({
      change: { done: 4, result: { failed: [{ reason: 'no-space', entry: '.scratch/suche/issues/01-feld.md' }] } }
    })
    expect(Object.keys(one.contents()).filter((path) => path.startsWith('.scratch/'))).toHaveLength(3)
  })
})

it('ein Ergebnis bleibt unter der Grenze eines Stroms; was nicht passt, wird gezählt', () => {
  const created = Array.from({ length: 5_000 }, (_, n) => `.scratch/${'x'.repeat(300)}/issues/${n}.md`)
  const failed = [{ reason: 'exists' as const, entry: 'a' }]
  const listed = listedResult({ epics: ['welt'], created, failed })
  expect(Buffer.byteLength(JSON.stringify(listed))).toBeLessThan(1024 * 1024)
  expect(listed.failed).toEqual(failed)
  expect(listed.created.length + listed.omitted).toBe(created.length)
  expect(listed.omitted).toBeGreaterThan(0)
})
