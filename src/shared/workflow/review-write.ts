import { verdictWords, type ReviewVerdict } from './review-verdict'
import type { ChangeFacts } from './apply-change'
import type { Language } from '../i18n'
import { messagesFor } from '../i18n'
import { canMove, columnOf, isArchived, isClosed, isReviewColumn, openBlockers } from './board'
import type { BugOrigin } from './review-bug'
import { noteLabel, type DecisionAction } from './review-action'
import type { Handoff } from './review-handoff'
import { setField } from './head'
import type { HeadEdit } from './head-lines'
import { appendComment, resolveTicket, withOneStatus } from './markdown'
import type { Ticket, WorkflowConfig } from './model'
import type { ReviewNote } from './review-notes'

/** Der Text eines neuen Bugs mit dem Rückverweis auf die Beanstandung (`reviewBugs`). */
export function bugMarkdown(markdown: string, origin: BugOrigin): HeadEdit {
  return setField(markdown, 'review_origin', JSON.stringify(origin), { quoted: true })
}

export interface ReviewChange {
  kind: 'review'
  action: DecisionAction | { kind: 'recommend'; verdict: ReviewVerdict }
  date: string
  notes: ReviewNote[]
  snapshotId?: string
}

function references(scope: Handoff | undefined, language: Language, id?: string) {
  if (!scope) return []
  const words = messagesFor(language).workflow.handoff
  const bugs = scope.bugs.map(
    (bug) => '[#' + bug.number + '](' + encodeURIComponent(bug.path.split('/').at(-1)!) + ') — ' + bug.title
  )
  const proofs = scope.proofs.map(
    (proof) => words.proof + ' · ' + proof.anchorKey + ' · ' + proof.revision + ' — ' + proof.text
  )
  const assets = scope.assets.map((file) => '[' + file.name.replace(/[[\]\\]/g, '') + '](' + file.src + ')')
  const link = scope.chat && id ? ['[' + words.chat + '](minimap-review:' + id + ')'] : []
  return [...bugs, ...proofs, ...assets, ...link]
}
interface Context {
  ticket: Ticket
  text: string
  config: WorkflowConfig
  language: Language
  facts: ChangeFacts
}
function addRecommendation(text: string, { date, verdict, reason }: ReviewVerdict) {
  const label = verdictWords[verdict]
  const result = appendComment(text, date + ', Review: ' + label + ' — ' + reason)
  return limited(result)
}

function limited(result: HeadEdit) {
  if (typeof result === 'string' && new TextEncoder().encode(result).length > 1000000)
    return { refused: 'limit' } as const
  return reviewed(result)
}

const reviewed = (result: HeadEdit) => (typeof result === 'string' ? { text: result } : { refused: result.reason })

export function reviewWrite(
  { ticket, text, config, language, facts }: Context,
  { action, date, notes, snapshotId }: ReviewChange
) {
  if (isClosed(ticket) || isArchived(ticket)) return { refused: 'closed' } as const
  if (facts.featureSunset) return { refused: 'sunset' } as const
  if (!isReviewColumn(columnOf(ticket, config), config)) return { refused: 'column' } as const
  if (action.kind === 'recommend') return addRecommendation(text, action.verdict)
  if (action.kind === 'accept') {
    if (openBlockers(ticket, facts.boardTickets ?? [], facts.boardDoneInMain ?? []).length)
      return { refused: 'blocked' } as const
    return reviewed(resolveTicket(text, ticket.statusText || ticket.status))
  }
  const stage = config.sessionTarget || config.mapping.claimed
  if (!canMove(ticket, stage, config) || isReviewColumn(stage, config)) return { refused: 'column' } as const
  const label = messagesFor(language).workflow.delivery.returned
  const notesText = notes.map(
    (note) => noteLabel(note, language) + ' — ' + note.text + ' · ' + note.id + '@' + note.version
  )
  const comment = [
    date + ', ' + label + ' — ' + action.task,
    ...notesText,
    ...references(action.handoff, language, snapshotId)
  ].join(' · ')
  const result = appendComment(withOneStatus(text, setField(text, 'stage', stage)), comment)
  return limited(result)
}
