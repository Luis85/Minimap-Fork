/**
 * Alles, was zur Prüfung eines Tickets geschrieben wird, wartet in einer Warteschlange (workflow-board/82): Solange ein
 * anderer an diesem Ticket schreibt, fängt keine Art an.
 */
import { expect, it } from 'vitest'
import type { ReviewWriting } from '@src/main/ports/review-writing'
import { evidenceOf, FRESH, POINT, REVIEWED, REVIEWED_PATH, reviewedWorld } from '@tests/support/reviewed-world'
import type { ReviewedWorld } from '@tests/support/reviewed-world'

const read = async (world: ReviewedWorld, operation: string, ticket: string) => world.window(operation, { ticket })
const choice = { path: 'x.ts', source: 'open' as const, stamp: 'd'.repeat(64), decision: 'object' as const }

/** Je Art: an welchem Ticket, wie sie schreibt und was danach anders ist. */
const KINDS: [
  string,
  string,
  (review: ReviewWriting, world: ReviewedWorld) => Promise<unknown>,
  (world: ReviewedWorld) => Promise<unknown>
][] = [
  [
    'Belege',
    REVIEWED_PATH,
    (review) => review.changeEvidence({ path: REVIEWED_PATH, ...POINT, change: { kind: 'text', text: 'Neu' } }),
    (world) => evidenceOf(world)
  ],
  [
    'Entscheidung zu einer Zusatzänderung',
    REVIEWED_PATH,
    (review) => review.chooseExtra(REVIEWED.scope, choice),
    (world) => world.window('board.extra-choices', REVIEWED.scope)
  ],
  [
    'Prüfablauf',
    REVIEWED_PATH,
    async (review, world) => {
      const { version } = (await read(world, 'board.runbook', REVIEWED_PATH)) as { version: string }
      return review.saveRunbook(REVIEWED_PATH, version, [])
    },
    (world) => read(world, 'board.runbook', REVIEWED_PATH)
  ],
  [
    'Auftrag',
    FRESH,
    (review, world) => review.beginAssignment(FRESH, world.revision(FRESH)),
    async (world) => ((await read(world, 'board.assignment', FRESH)) as { original: unknown }).original
  ]
]

it.each(KINDS)('%s: wartet, bis der andere fertig ist', async (_name, ticket, write, shown) => {
  const world = await reviewedWorld()
  let release = () => {}
  const held = world.parts.board.state.serially(
    `review-documents:${JSON.stringify([world.environment, ticket])}`,
    () => new Promise<void>((resolve) => (release = resolve))
  )
  const before = await shown(world)
  const caller = { caller: { kind: 'owner' } as const, environment: world.environment }
  const writing = world.services.use('reviewWriting', caller, (review) => write(review, world))
  await new Promise((resolve) => setTimeout(resolve, 30))
  expect(await shown(world)).toEqual(before)
  release()
  await held
  expect(await writing).not.toHaveProperty('reason')
  expect(await shown(world)).not.toEqual(before)
})
