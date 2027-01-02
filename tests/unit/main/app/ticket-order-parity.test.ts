/**
 * Tickets ordnen über Fenster und CLI (workflow-board/101, ADR 0074): derselbe Vertrag für jeden Aufrufer, ein Agent wie
 * bei der Rangfolge der Features, und nichts geht still verloren, auch nicht bei einer unlesbaren Datei.
 */
import { describe, expect, it } from 'vitest'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { boardSaveConfig } from '@src/shared/agent-api/operations/set-up-the-board'
import { boardOrderTickets } from '@src/shared/agent-api/operations/order-the-tickets'
import { traitsOf } from '@src/shared/agent-api/define-operation'
import { REPO_CONFIG_PATH } from '@src/shared/workflow/model'
import { codex, ownAgent } from '@tests/support/agent-api-example'
import { boardWriters } from '@tests/support/board-writers'
import { gateOfBoard } from '@tests/support/window-operations'

const FILE = '.minimap/ticket-order.json'
const ticket = (status = 'ready-for-agent') => `# T\n\n**Type:** task\n\n**Status:** ${status}\n`
const FILES = {
  '.scratch/a/issues/01-eins.md': ticket(),
  '.scratch/a/issues/02-zwei.md': ticket(),
  '.scratch/a/issues/03-fertig.md': ticket('resolved'),
  '.scratch/b/issues/01-drei.md': ticket()
}
const orderFile = (...tickets: string[]) => `${JSON.stringify({ version: 1, tickets }, null, 2)}\n`
type World = Awaited<ReturnType<typeof boardWriters>>
interface Order {
  tickets: string[]
  revision: string
  problem: string | null
}
const faces = ['window', 'cli'] as const
const read = (world: World, face: (typeof faces)[number] = 'window') =>
  world[face]('board.ticket-order', {}) as Promise<Order>
const save = (world: World, tickets: string[], revision: string, face: (typeof faces)[number] = 'window') =>
  world[face]('board.order-tickets', { tickets, revision })

describe.each(faces)('Der Vertrag über %s', (face) => {
  it('ordnet zum ersten Mal, ordnet um und nimmt wieder heraus', async () => {
    const world = await boardWriters(FILES)
    const none = await read(world, face)
    expect(none).toEqual({ tickets: [], revision: expect.any(String), problem: null })
    const first = (await save(world, ['b/01', 'a/02'], none.revision, face)) as Order
    expect(first).toEqual({ tickets: ['b/01', 'a/02'], dropped: [], revision: world.revision(FILE) })
    expect(world.text(FILE)).toBe(orderFile('b/01', 'a/02'))
    expect(await read(world, face)).toEqual({ tickets: first.tickets, revision: first.revision, problem: null })
    const next = (await save(world, ['a/02'], first.revision, face)) as Order
    expect(world.text(FILE)).toBe(orderFile('a/02'))
    expect(await save(world, [], next.revision, face)).toMatchObject({ tickets: [] })
    expect(world.text(FILE)).toBe('{\n  "version": 1,\n  "tickets": []\n}\n')
  })

  it('lässt Erledigtes und Fehlendes weg und nennt es; eine Zeile ohne Ticket ist ungültig', async () => {
    const world = await boardWriters(FILES, { worktrees: [] })
    const { revision } = await read(world)
    expect(await save(world, ['a/03', 'a/02', 'weg/01'], revision, face)).toMatchObject({
      ...{ tickets: ['a/02'], dropped: ['a/03', 'weg/01'] }
    })
    const before = world.contents()
    for (const wrong of ['a', 'a/b/01', 'a/x', '../a/01', ''])
      expect(await save(world, [wrong], world.revision(FILE), face), wrong).toMatchObject({ reason: 'invalid-input' })
    expect(world.contents()).toEqual(before)
  })

  it('schreibt nicht über einen anderen Stand, auch wenn die Datei erst entstand oder verschwand', async () => {
    const world = await boardWriters(FILES)
    const { revision: none } = await read(world)
    const outside = orderFile('b/01')
    await world.parts.files.makeFolder(world.environment, '.minimap' as never)
    await world.parts.files.writeText(world.environment, FILE as never, outside, 'any')
    expect(await save(world, ['a/01'], none, face)).toEqual({ reason: 'revision-changed' })
    expect(world.text(FILE)).toBe(outside)
    const { revision } = await read(world)
    // Derselbe Inhalt mit anderem Zeilenende ist ein anderer Stand.
    await world.parts.files.writeText(world.environment, FILE as never, outside.replaceAll('\n', '\r\n'), 'any')
    expect(await save(world, ['a/01'], revision, face)).toEqual({ reason: 'revision-changed' })
    await world.parts.files.remove(world.environment, FILE as never)
    expect(await save(world, ['a/01'], revision, face)).toEqual({ reason: 'revision-changed' })
    expect(world.text(FILE)).toBeUndefined()
  })

  it.each([
    ['unlesbar', '{ "version": 1,', 'invalid'],
    ['leer', '', 'invalid'],
    ['aus einer neueren Fassung', '{ "version": 2, "tickets": ["a/01"] }', 'version']
  ])('überschreibt eine Datei nie, die %s ist, und nennt den Grund', async (_name, content, problem) => {
    const world = await boardWriters({ ...FILES, [FILE]: content })
    const order = await read(world, face)
    expect(order).toMatchObject({ tickets: [], problem })
    for (const revision of [order.revision, 'none', world.revision(FILE)])
      expect(await save(world, ['a/01'], revision, face)).toEqual({ reason: 'order-unreadable' })
    expect(world.text(FILE)).toBe(content)
    // Das Board sagt es auch; der Autopilot hat dann keine Folge.
    expect(await world.window('board.watch', {})).toMatchObject({ ticketOrder: { tickets: [], problem } })
  })
})

it('ist die Konfiguration unlesbar und damit der Ordner der Tickets unklar, fällt kein Ticket heraus', async () => {
  const files = { ...FILES, [REPO_CONFIG_PATH]: '<<<<<<< HEAD\n{}\n', [FILE]: orderFile('weg/01', 'a/03', 'a/01') }
  const world = await boardWriters(files, { worktrees: [] })
  const { tickets, revision } = await read(world)
  expect(await save(world, tickets, revision)).toMatchObject({ tickets: ['weg/01', 'a/03', 'a/01'], dropped: [] })
})

describe('Zwei Geräte ordnen zugleich', () => {
  it.each([
    ['zum ersten Mal', FILES],
    ['eine vorhandene Folge', { ...FILES, [FILE]: orderFile('a/01') }]
  ])('%s: Eines gewinnt, das andere erfährt es, und seine Änderung geht mit dem neuen Stand', async (_name, files) => {
    const world = await boardWriters(files)
    const { revision } = await read(world)
    const answers = await Promise.all([
      save(world, ['a/02', 'a/01'], revision, 'window'),
      save(world, ['b/01', 'a/01'], revision, 'cli')
    ])
    expect(answers.filter((one) => 'tickets' in (one as object))).toHaveLength(1)
    expect(answers).toContainEqual({ reason: 'revision-changed' })
    const now = await read(world)
    expect(world.text(FILE)).toBe(orderFile(...now.tickets))
    const both = [...new Set([...now.tickets, 'a/02', 'b/01'])]
    expect(await save(world, both, now.revision)).toMatchObject({ tickets: both })
  })

  it('ändert ein anderes Programm die Datei, während Minimap schreibt, bleibt dessen Fassung', async () => {
    const theirs = orderFile('b/01')
    let armed = false
    const world = await boardWriters(
      { ...FILES, [FILE]: orderFile('a/01') },
      {
        wrap: (files): EnvironmentFiles => ({
          ...files,
          // Nach der Prüfung des Stands, vor dem Schreiben.
          update: (async (...args: Parameters<EnvironmentFiles['update']>) => {
            if (armed) await files.writeText(args[0], args[1], theirs, 'any')
            return files.update(...args)
          }) as EnvironmentFiles['update']
        })
      }
    )
    const { revision } = await read(world)
    armed = true
    expect(await save(world, ['a/02'], revision)).toEqual({ reason: 'revision-changed' })
    expect(world.text(FILE)).toBe(theirs)
  })
})

it('scheitert das Schreiben, bleibt die Folge, und die Antwort nennt die Datei', async () => {
  const before = orderFile('a/01')
  const refuse = async () => ({ reason: 'no-space' as const })
  const world = await boardWriters({ ...FILES, [FILE]: before }, { wrap: (files) => ({ ...files, update: refuse }) })
  const { revision } = await read(world)
  expect(await world.cliRefusal('board.order-tickets', { tickets: ['a/02'], revision })).toEqual({
    reason: 'write-failed',
    detail: { file: { reason: 'no-space', entry: FILE } }
  })
  expect(world.text(FILE)).toBe(before)
})

describe('Rechte wie bei den Features', () => {
  it('Ändern verlangt dieselbe Stufe und lässt dieselben Aufrufer zu wie die Rangfolge der Features', () => {
    expect(boardOrderTickets.access).toBe(boardSaveConfig.access)
    expect(traitsOf(boardOrderTickets)).toMatchObject({ humanOnly: traitsOf(boardSaveConfig).humanOnly })
  })

  it('mit „Sehen“ liest ein Agent die Folge und ändert sie nicht', async () => {
    const world = await boardWriters({ ...FILES, [FILE]: orderFile('a/01') }, { level: 'see' })
    const order = await read(world, 'cli')
    expect(order.tickets).toEqual(['a/01'])
    expect(await save(world, ['a/02'], order.revision, 'cli')).toEqual({ reason: 'access-pending' })
    expect(world.text(FILE)).toBe(orderFile('a/01'))
  })

  it.each([codex, ownAgent])('mit „Steuern“ ordnet auch ein Agent ($kind)', async (agent) => {
    const world = await boardWriters(FILES)
    const caller = { ...agent, environment: world.environment }
    const gate = gateOfBoard(world.services)
    const input = { tickets: ['a/02'], revision: (await read(world)).revision }
    expect(await gate.answer({ operation: 'board.order-tickets', caller, input })).toMatchObject({
      value: { tickets: ['a/02'] }
    })
    expect(await gate.answer({ operation: 'board.ticket-order', caller, input: {} })).toMatchObject({
      value: { tickets: ['a/02'] }
    })
  })
})

it('Lesen schreibt nichts, auch wenn die Folge Erledigtes und Fehlendes nennt', async () => {
  const world = await boardWriters({ ...FILES, [FILE]: orderFile('weg/01', 'a/03', 'a/02') })
  const before = world.contents()
  expect((await read(world)).tickets).toEqual(['weg/01', 'a/03', 'a/02'])
  expect(await world.window('board.watch', {})).toMatchObject({
    ticketOrder: { tickets: ['weg/01', 'a/03', 'a/02'], revision: world.revision(FILE) }
  })
  expect(world.contents()).toEqual(before)
})

it('das Board trägt die Folge nur ganz: ohne Datei und für ein einzelnes Feature fehlt sie', async () => {
  const world = await boardWriters(FILES)
  expect(await world.window('board.watch', {})).not.toHaveProperty('ticketOrder')
  await save(world, ['a/02'], (await read(world)).revision)
  expect(await world.window('board.watch', {})).toMatchObject({ ticketOrder: { tickets: ['a/02'] } })
  expect(await world.window('board.watch', { feature: 'a' })).not.toHaveProperty('ticketOrder')
})

it('ordnen berührt die Konfiguration nicht', async () => {
  const world = await boardWriters(FILES)
  await save(world, ['a/02'], (await read(world)).revision)
  expect(world.text(REPO_CONFIG_PATH)).toBeUndefined()
})
