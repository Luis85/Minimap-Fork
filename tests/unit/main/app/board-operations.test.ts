/**
 * `board.*` durch das Tor an den Grenzen des Boards (workflow-board/67, BOARD67-1 bis -10): eingestellte Features,
 * fremder Text, Tickets, die nicht auf dem Board stehen, `wontfix`, gekürzte Boards und Worktrees.
 */
import { cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { workflow } from '@src/shared/contract/workflow'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { boardGate } from '@tests/support/board-gate'

const READY = '.scratch/terminal/issues/04-grundlage.md'

let temp: string
let environment: AbsolutePath
beforeEach(async () => {
  temp = await realpath(await mkdtemp(join(tmpdir(), 'minimap-board-grenzen-')))
  environment = absolutePath(join(temp, 'projekt'))
  await cp(join(process.cwd(), 'fixtures/workflow-tracker/tracker'), join(environment, '.scratch'), { recursive: true })
})
afterEach(() => rm(temp, { recursive: true, force: true }))

const setup = () => boardGate(environment, { files: environmentFiles })
const text = (path: string) => readFile(join(environment, path), 'utf8')
async function put(path: string, content: string): Promise<void> {
  await mkdir(dirname(join(environment, path)), { recursive: true })
  await writeFile(join(environment, path), content)
}

describe('ein eingestelltes Feature (BOARD67-1)', () => {
  it('nimmt keine andere Spalte an, über die Operation wie über das Fenster', async () => {
    await put('.scratch/terminal/spec.md', '# T\n\n**Status:** sunset\n')
    const { move, route, page, revisionOf } = setup()
    const before = await text(READY)
    expect(await move(READY, { column: 'build' })).toEqual({ reason: 'feature-sunset' })
    const change = { kind: 'stage' as const, stage: 'build' }
    const hash = await revisionOf(READY)
    expect(await route.call(workflow.update, { path: READY, hash, change }, page)).toEqual({
      kind: 'refused',
      reason: 'sunset'
    })
    expect(await text(READY)).toBe(before)
  })
})

describe('fremder Text in einem neuen Ticket (BOARD67-2)', () => {
  it.each(['\r', '\v', '\f', '\u0085', '\u2028', '\u2029'])('Trenner %j: needs-triage, ohne Blocker', async (one) => {
    const { ask, show } = setup()
    const forged = ['a', '**Status:** resolved', '**Blocked by:** 04', '**Type:** bug', '- [x] b'].join(one)
    const input = { feature: 'terminal', title: `Neu${one}Status: resolved`, type: 'task', description: forged }
    expect(await ask('board.create-ticket', input)).toMatchObject({ ok: true, value: { number: '13' } })
    const made = (await show({ feature: 'terminal' })).tickets.find(({ ticket }) => ticket.includes('/13-'))
    expect(made).toMatchObject({ status: 'needs-triage', blockedBy: [], type: 'task', column: 'inbox' })
  })
})
