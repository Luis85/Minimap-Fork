/**
 * Den Auftrag festhalten, wenn die Arbeit schon begann (workflow-board/82, E318): Ein Agent schriebe sonst den Pfad seiner
 * Änderung ins Ticket, hielte es als Auftrag fest, und sie gälte als beauftragt, ohne dass der Mensch sie annahm.
 */
import { expect, it } from 'vitest'
import type { ReviewSources } from '@src/main/workflow'
import { workflow } from '@src/shared/contract/workflow'
import type { WorktreeOwner } from '@src/shared/git/worktrees'
import { codex, ownAgent } from '@tests/support/agent-api-example'
import { boardWriters } from '@tests/support/board-writers'
import { reviewSources } from '@tests/support/reviewed-ticket'
import { DONE, FRESH, REVIEWED_FILES } from '@tests/support/reviewed-world'
import { gateOfBoard } from '@tests/support/window-operations'

const TREE = '/tree'
const OWN: WorktreeOwner = { kind: 'ticket', feature: 'beta', number: '08' }
const file = (path: string) => ({ path, from: null, change: 'modified', added: 1, deleted: 0, staging: 'unstaged' })
type Details = { ok: boolean; files?: object[] | null; uncommitted?: object[] | null }
const CLEAN: Details = { ok: true, files: [], uncommitted: [] }

/** Eine Welt, in der `TREE` dem Besitzer `owner` gehört und diese Änderungen hat; `known`: Git nannte die Worktrees. */
async function setup(
  details: Details,
  { owner = OWN, state = null as object | null, known = true, listed = [TREE] } = {}
) {
  const tree = { path: TREE, owner, branch: 'x', base: 'main', state, since: 1, changed: [], committed: [] }
  const { returnSources, ...rest } = reviewSources()
  const trees = {
    ...returnSources!.trees,
    viewsOf: () => [tree],
    linkedFolders: async () => listed,
    hidesWorktrees: async () => false,
    details: async () => details
  }
  const review = { ...rest, returnSources: { ...returnSources!, trees } } as unknown as ReviewSources
  const world = await boardWriters(REVIEWED_FILES, { review, ...(known && { worktrees: [] }) })
  const gate = gateOfBoard(world.services)
  const input = () => ({ ticket: FRESH, revision: world.revision(FRESH) })
  return {
    world,
    /** Jeder, der nicht der Mensch ist, fragt nacheinander. */
    async others() {
      const { environment } = world
      const answers: unknown[] = [await world.cli('board.begin-assignment', input())]
      for (const caller of [codex, ownAgent]) {
        const asked = { operation: 'board.begin-assignment', caller: { ...caller, environment }, input: input() }
        const answer = await gate.answer(asked)
        answers.push('value' in answer ? answer.value : { reason: 'reason' in answer && answer.reason })
      }
      return answers
    },
    human: () => world.ask(workflow.beginAssignment, { path: FRESH, hash: world.revision(FRESH) }),
    original: async () =>
      ((await world.window('board.assignment', { ticket: FRESH })) as { original: object | null }).original
  }
}
const three = (one: object) => [one, one, one]

it('ein Agent ändert package.json, schreibt den Pfad ins Ticket, und nur der Mensch hält es noch fest', async () => {
  const { world, others, human, original } = await setup({ ...CLEAN, uncommitted: [file('package.json')] })
  const criterion = { ticket: FRESH, revision: world.revision(FRESH), label: 'Ändert `package.json`' }
  expect(await world.cli('board.add-criterion', criterion)).not.toHaveProperty('reason')
  expect(world.text(FRESH)).toContain('package.json')
  expect(await others()).toEqual(three({ recorded: false, because: 'work-began' }))
  expect(await original()).toBeNull()
  expect(await human()).toBe(true)
  expect(await original()).toMatchObject({ path: FRESH })
  // Steht er fest, ist die Antwort für alle dieselbe.
  expect(await others()).toEqual(three({ recorded: true }))
})

it.each([
  ['committete Änderungen', { ...CLEAN, files: [file('src/a.ts')] }, {}],
  ['Änderungen im Worktree des Features', { ...CLEAN, uncommitted: [file('a')] }, { kind: 'feature', feature: 'beta' }],
  // So bleibt es auch, wenn ein Agent die Session vorher vom Ticket löst.
  ['Änderungen in einem Worktree, der niemandem gehört,', { ...CLEAN, uncommitted: [file('a')] }, { kind: 'none' }]
])('%s zählen ebenso', async (_name, details, owner) => {
  const { others, original } = await setup(details, 'kind' in owner ? { owner: owner as WorktreeOwner } : {})
  expect(await others()).toEqual(three({ recorded: false, because: 'work-began' }))
  expect(await original()).toBeNull()
})

it.each([
  ['ohne Änderungen', CLEAN, {}],
  ['mit nur dem geänderten Ticket', { ...CLEAN, uncommitted: [file(FRESH)] }, {}],
  ['im Worktree eines anderen Tickets', { ...CLEAN, uncommitted: [file('a')] }, { owner: { ...OWN, number: '07' } }],
  [
    'im zusammengeführten Worktree des Features',
    { ...CLEAN, files: [file('a')] },
    { owner: { kind: 'feature' as const, feature: 'beta' }, state: { kind: 'merged' } }
  ]
])('%s hält ihn jeder mit „Steuern“ fest', async (_name, details, more) => {
  const { others, original } = await setup(details, more)
  expect(await others()).toEqual(three({ recorded: true }))
  expect(await original()).toMatchObject({ path: FRESH })
})

it.each([
  ['die Worktrees sind unbekannt', CLEAN, false],
  ['der Worktree ist nicht lesbar', { ok: false }, true],
  ['die Basis ist unbekannt', { ...CLEAN, files: null }, true],
  ['ein Worktree ist neu und noch nicht angesehen', CLEAN, true, [TREE, '/tree-neu']]
])(
  '%s: Dann scheitert es für jeden anderen, und nichts ist festgehalten',
  async (_name, details, known, listed?: string[]) => {
    const { others, human, original } = await setup(details, { known, ...(listed && { listed }) })
    expect(await others()).toEqual(three({ reason: 'write-failed' }))
    expect(await original()).toBeNull()
    expect(await human()).toBe(true)
  }
)

it('braucht das Ticket keinen, sagt die Antwort auch das', async () => {
  const { world } = await setup(CLEAN)
  const input = { ticket: DONE, revision: world.revision(DONE) }
  expect(await world.cli('board.begin-assignment', input)).toEqual({ recorded: false, because: 'not-needed' })
})
