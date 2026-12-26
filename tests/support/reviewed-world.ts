/**
 * Ein Board im Speicher mit einem Ticket mitten in der Prüfung, über das Fenster, CLI und jeder andere Aufrufer schreiben
 * (workflow-board/82).
 */
import type { PointEvidence } from '@src/shared/workflow/point-evidence'
import type { ReviewNote } from '@src/shared/workflow/review-notes'
import { boardWriters } from './board-writers'
import { reviewedTicket, withoutWorktrees } from './reviewed-ticket'

export type ReviewedWorld = Awaited<ReturnType<typeof boardWriters>>

export const REVIEWED = reviewedTicket('.scratch/beta/issues/07-geprueft.md', 'Geprüft')
export const REVIEWED_PATH = REVIEWED.path
/** Ein Ticket ohne Prüfablauf und Belege, bereit zur Umsetzung. */
export const FRESH = '.scratch/beta/issues/08-neu.md'
/** Eins, das zur Prüfung steht. */
export const DONE = '.scratch/gamma/issues/01-fertig.md'
export const REVIEWED_FILES: Record<string, string | Uint8Array> = {
  ...REVIEWED.files,
  '.scratch/beta/spec.md': '# Beta\n',
  [FRESH]: '# 08: Neu\n\n**Type:** task\n\n**Status:** ready-for-agent\n',
  [DONE]: '---\nstage: verify\n---\n\n# 01: Fertig\n\n**Type:** task\n\n**Status:** ready-for-agent\n'
}
/** Eine Kennung, die es dort noch nicht gibt. */
export const NEW_ID = '4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f77'
export const POINT = { pointId: 'criterion:0', revision: 'r1', anchorKey: 'Eins', target: 'point' as const }

export async function reviewedWorld(options: Parameters<typeof boardWriters>[1] = {}): Promise<ReviewedWorld> {
  const world = await boardWriters(REVIEWED_FILES, { worktrees: [], review: withoutWorktrees(), ...options })
  REVIEWED.save(world.parts.reviewProfile, world.environment)
  return world
}
/** Zwei gleiche Welten: In der einen schreibt das Fenster, in der anderen die CLI. */
export const worldPair = async (): Promise<[ReviewedWorld, ReviewedWorld]> => [
  await reviewedWorld(),
  await reviewedWorld()
]

export const evidenceOf = async (world: ReviewedWorld, ticket = REVIEWED_PATH) =>
  ((await world.window('board.point-evidence', { ticket })) as { entries: PointEvidence[] }).entries
export const notesOf = async (world: ReviewedWorld, ticket = REVIEWED_PATH) =>
  ((await world.window('board.review-notes', { ticket })) as { notes: ReviewNote[] }).notes
