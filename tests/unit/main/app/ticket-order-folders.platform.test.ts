/**
 * Die Folge einzelner Tickets an echten Ordnern (workflow-board/101, ADR 0074): Es gilt allein die Fassung im Hauptordner,
 * auch für einen Aufrufer in einem Worktree, und es geht ohne Git-Repository.
 */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { pathPlatform } from '@src/main/adapters/platform'
import { environmentOfRun } from '@src/main/agent-api/environment-of'
import { createAgentBoard } from '@src/main/workflow'
import { absolutePath } from '@src/shared/brands'
import { boardParts } from '@tests/fakes/agent-board'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

const FILE = '.minimap/ticket-order.json'
const orderFile = (...tickets: string[]) => `${JSON.stringify({ version: 1, tickets }, null, 2)}\n`
const TICKET = '# T\n\n**Type:** task\n\n**Status:** ready-for-agent\n'

function folderWith(files: Record<string, string>): string {
  const folder = realpathSync.native(mkdtempSync(join(tmpdir(), 'minimap-folge-')))
  onTestFinished(() => rmSync(folder, { recursive: true, force: true }))
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(folder, path, '..'), { recursive: true })
    writeFileSync(join(folder, path), text)
  }
  return folder
}

describe('Hauptordner und Worktree', () => {
  const tickets = { '.scratch/a/issues/01-t.md': TICKET, '.scratch/a/issues/02-t.md': TICKET }

  function setup(here: Record<string, string>) {
    const main = absolutePath(folderWith({ ...tickets, ...here }))
    const worktree = folderWith({ ...tickets, '.scratch/a/issues/03-t.md': TICKET, [FILE]: orderFile('a/02') })
    const view = {
      ...{ path: worktree, branch: 'minimap/a/03-t', base: 'main', owner: { kind: 'none' as const } },
      ...{ state: { kind: 'clean' as const }, since: 0, changed: ['.scratch/a/issues/03-t.md'] }
    }
    const parts = boardParts(environmentFiles, [], [view as never])
    return { main, worktree, board: createAgentBoard(parts)({ kind: 'owner' }) }
  }

  it('eine abweichende Fassung im Worktree ordnet nichts und bleibt beim Ordnen, wie sie ist', async () => {
    const { main, worktree, board } = setup({ [FILE]: orderFile('a/01') })
    expect((await board.order(main)).tickets).toEqual(['a/01'])
    expect((await board.read(main)).snapshot.ticketOrder?.tickets).toEqual(['a/01'])
    const { revision } = await board.order(main)
    // Ein Ticket, das es nur im Worktree gibt, lässt sich trotzdem ordnen.
    expect(await board.saveOrder(main, ['a/03', 'a/01'], revision)).toMatchObject({ kind: 'saved', dropped: [] })
    expect(readFileSync(join(main, FILE), 'utf8')).toBe(orderFile('a/03', 'a/01'))
    expect(readFileSync(join(worktree, FILE), 'utf8')).toBe(orderFile('a/02'))
  })

  it('ohne Datei im Hauptordner gilt keine, auch wenn der Worktree eine hat', async () => {
    const { main, board } = setup({})
    expect((await board.order(main)).tickets).toEqual([])
    expect((await board.read(main)).snapshot.ticketOrder).toBeUndefined()
  })

  it('ein Ticket, das gerade nur unlesbar im Worktree liegt, bleibt in der Folge', async () => {
    const { main, worktree, board } = setup({ [FILE]: orderFile('a/03', 'a/01') })
    const broken = join(worktree, '.scratch/a/issues/03-t.md')
    writeFileSync(broken, Buffer.from([0, 255, 254, 0]))
    expect((await board.read(main)).snapshot.tickets.map(({ number }) => number)).not.toContain('03')
    const { tickets, revision } = await board.order(main)
    expect(await board.saveOrder(main, tickets, revision)).toMatchObject({ kind: 'saved', dropped: [] })
    expect((await board.order(main)).tickets).toEqual(['a/03', 'a/01'])
  })

  it('wer im Worktree arbeitet, meint den Hauptordner', () => {
    const { main, worktree } = setup({})
    const places = { environments: [main], rootsOf: () => [worktree] }
    expect(environmentOfRun(join(worktree, '.scratch'), places, pathPlatform)).toBe(main)
  })
})

describe('Verweise', () => {
  it('ein Verweis nach draußen gilt als unlesbar; weder er noch sein Ziel ändert sich', async () => {
    const main = absolutePath(folderWith({ '.scratch/a/issues/01-t.md': TICKET, '.minimap/x': '' }))
    const outside = folderWith({ 'order.json': orderFile('a/01') })
    // Ein Ordnerverweis statt eines Dateiverweises: Den legt Windows auch ohne Rechte an.
    symlinkSync(outside, join(main, FILE), 'junction')
    const board = createAgentBoard(boardParts(environmentFiles, [], []))({ kind: 'owner' })
    const order = await board.order(main)
    expect(order).toMatchObject({ tickets: [], problem: 'invalid' })
    expect(await board.saveOrder(main, ['a/01'], order.revision)).toEqual({ kind: 'unreadable' })
    expect(readFileSync(join(outside, 'order.json'), 'utf8')).toBe(orderFile('a/01'))
  })

  it('führt `.minimap` hinaus, entsteht dort nichts', async () => {
    const main = absolutePath(folderWith({ '.scratch/a/issues/01-t.md': TICKET }))
    const outside = folderWith({})
    symlinkSync(outside, join(main, '.minimap'), 'junction')
    const board = createAgentBoard(boardParts(environmentFiles, [], []))({ kind: 'owner' })
    const { revision } = await board.order(main)
    expect(await board.saveOrder(main, ['a/01'], revision)).toEqual({ kind: 'refused' })
    expect(existsSync(join(outside, 'ticket-order.json'))).toBe(false)
  })
})

describe('Im Kern ohne Fenster, in einem Ordner ohne Git-Repository', () => {
  useComposeFolder()

  it('ordnen, lesen und folgen geht; wer folgt, erfährt auch eine Änderung außerhalb von Minimap', async () => {
    const [folder, foreign] = [project(), project()]
    const watcher = fakeFileWatcher()
    expect(existsSync(join(folder, '.git'))).toBe(false)
    const { ask, follow } = await serveFolders([folder, foreign], { over: { watcher } })
    const board = follow(folder, ['board', 'watch'])
    expect((await board.next(1)).result['snapshot']).not.toHaveProperty('ticketOrder')
    const none = (await ask(folder, ['board', 'ticket-order'])).result
    const input = { tickets: ['weg/01', 'terminal/04'], revision: none['revision'] }
    const saved = await ask(folder, ['board', 'order-tickets', JSON.stringify(input)], foreign)
    expect(saved).toMatchObject({ ok: true, result: { tickets: ['terminal/04'], dropped: ['weg/01'] } })
    expect((await board.next(2)).result['change']).toMatchObject({
      ticketOrder: { tickets: ['terminal/04'], revision: saved.result['revision'] }
    })
    writeFileSync(join(folder, FILE), '<<<<<<< HEAD\n')
    watcher.at(join(folder, FILE))!.touch()
    expect((await board.next(3)).result['change']).toMatchObject({ ticketOrder: { tickets: [], problem: 'invalid' } })
    await board.stop()
    expect(existsSync(join(foreign, FILE))).toBe(false)
  }, 20_000)
})
