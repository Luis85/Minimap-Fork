/**
 * Je Operation, die zur Prüfung eines Tickets schreibt (workflow-board/82), eine Eingabe, die überall einen Wert ergibt,
 * und was davor da sein muss: eine übergebene Notiz und eine schnelle Abnahme. Kennung und Token sind darin fest; der Test
 * stellt dafür `randomUUID` auf `ID`.
 */
import { sha256OfText } from '@src/main/adapters/node-hash'
import type { EnvironmentServices } from '@src/main/ports/environment-services'
import type { ReviewProfile } from '@src/main/ports/review-profile'
import { createReviewNotes } from '@src/main/workflow'
import { entryPath, type AbsolutePath } from '@src/shared/brands'
import { ASSET_ID, type reviewedTicket } from './reviewed-ticket'

type Reviewed = ReturnType<typeof reviewedTicket>

const ID = '4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f77'
const FINISHED = '.scratch/gamma/issues/01-fertig.md'
const VERIFY = '---\nstage: verify\n---\n\n# 01: Fertig\n\n**Status:** ready-for-agent\n'
/** Das Ticket, das schnell abgenommen ist. */
export const FINISHED_FILES = { [FINISHED]: VERIFY }

/** `unreviewed`: ein Ticket (`…/issues/NN-….md`) ohne Prüfablauf, mit seinem Stand. */
export function reviewWriteExamples(
  reviewed: Reviewed,
  environment: AbsolutePath,
  unreviewed: { ticket: string; revision: string }
) {
  const point = { ticket: reviewed.path, pointId: 'criterion:0', revision: 'r1', anchorKey: 'Eins', target: 'point' }
  const one = { ticket: reviewed.path, id: ID, version: 2 }
  const several = { ticket: reviewed.path, targets: [{ id: ID, version: 2 }] }
  const book = unreviewed.ticket.replace(/issues\/(\d+)-.*$/, 'issues/runbooks/$1.json')
  return {
    'board.undo-quick-acceptance': [{ token: ID }],
    'board.report-bug': [
      {
        ...{
          ticket: reviewed.path,
          ticketRevision: sha256OfText(String(reviewed.files[reviewed.path])),
          requestId: ID,
          title: 'Leer',
          actual: 'Leer',
          expected: 'Voll',
          steps: ''
        },
        ...{ pointId: 'p', pointTitle: 'P', revision: 'r1', anchorKey: 'a' }
      }
    ],
    'board.write-point-text': [{ ...point, text: 'Neu' }],
    'board.add-point-asset': [{ ...point, name: 'a.log', data: 'T0s=' }],
    'board.remove-point-asset': [{ ...point, id: ASSET_ID }],
    'board.choose-extra': [
      { ...reviewed.scope, path: 'a.ts', source: 'open', stamp: 'd'.repeat(64), decision: 'object' }
    ],
    'board.save-runbook': [
      {
        ticket: unreviewed.ticket,
        version: sha256OfText(JSON.stringify([environment, book, undefined])),
        steps: []
      }
    ],
    'board.begin-assignment': [{ ...unreviewed }],
    'board.begin-review-notes': [several],
    'board.correct-review-notes': [several],
    'board.add-review-note': [
      { ticket: unreviewed.ticket, note: { kind: 'note', revision: 'r1', anchor: { kind: 'ticket' }, text: 'Neu' } }
    ],
    'board.edit-review-note': [{ ...one, text: 'Neu' }],
    'board.publish-review-note': [{ ...one, as: 'note' }],
    'board.withdraw-objection': [one],
    'board.remove-review-note': [one],
    'board.hand-off-review-notes': [several],
    'board.confirm-review-notes': [several],
    'board.reopen-confirmed-notes': [several]
  } satisfies Record<string, [object]>
}

export async function prepareReviewWrites(
  { path }: Reviewed,
  profile: ReviewProfile,
  services: EnvironmentServices,
  environment: AbsolutePath
): Promise<void> {
  const notes = createReviewNotes(profile)
  const note = { kind: 'note', revision: 'r1', anchor: { kind: 'ticket' }, text: 'Offen' } as const
  notes.change(environment, path, { kind: 'create', id: ID, note }, 'human')
  notes.change(environment, path, { kind: 'handoff', targets: [{ id: ID, version: 1 }] }, 'human')
  await services.use('quickAcceptance', { caller: { kind: 'owner' }, environment }, (quick) =>
    quick.accept(entryPath(FINISHED), sha256OfText(VERIFY), async () => true)
  )
}
