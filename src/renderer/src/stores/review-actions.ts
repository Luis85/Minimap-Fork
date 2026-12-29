import { defineStore } from 'pinia'
import { ref, shallowReactive } from 'vue'
import { commentItems } from '../workflow/workflow-notices'
import { readHandoffChat } from '../workflow/handoff-chat'
import { quickActions } from './quick-accept'
import type { Ticket, TicketWriteResult } from '../../../shared/workflow/model'
import type { DecisionAction } from '../../../shared/workflow/review-write'
import type { ReviewSelection } from '../../../shared/workflow/return-history'
import type { ReviewNote } from '../../../shared/workflow/review-notes'
import { api } from '../app/api'
import { m } from '../composables/use-i18n'
import { fileProblemMessage } from '../errors/readable-error'
import { useWorkflowTemplatesStore } from './workflow-templates'
import { useWorkflowWritesStore } from './workflow-writes'
import { useReturnDraftsStore, type DraftEnding } from './return-drafts'

interface Submission {
  confirmed?: number[]
  review?: ReviewSelection | undefined
  ticket: Ticket
  action: DecisionAction
  notes: ReviewNote[]
  start: boolean
  stand: string
  warnings: string[]
  /** Der Start der Session ist entschieden; `submit` wartet darauf nicht. */
  started?: () => void
}
export interface Receipt {
  quick?: boolean
  comment?: string | undefined
  kind: DecisionAction['kind']
  time: number
  stand: string
  warnings: string[]
  handedOff: boolean
  session: 'none' | 'pending' | 'started' | 'unlinked' | 'failed' | 'statusFailed'
}
interface Asked {
  path: string
  kind: DecisionAction['kind']
}
/** „Geändert“ ohne Ticket: Geschrieben sein kann es trotzdem, nur lesen ließ es sich danach nicht. */
function endDraft(ending: DraftEnding, write: TicketWriteResult) {
  if (write.kind === 'saved') ending.saved()
  else if (write.kind === 'changed' && !write.ticket) ending.unclear()
  else ending.refused()
}
export const useReviewActionsStore = defineStore('review-actions', () => {
  const writes = useWorkflowWritesStore()
  const templates = useWorkflowTemplatesStore()
  const drafts = useReturnDraftsStore()
  const receipts = shallowReactive(new Map<string, Receipt>())
  const busy = ref(new Set<string>())
  /** Die Entscheidung, die noch wartet oder im offenen Dialog fragt. */
  const asking = ref<Asked>()
  /** Die Entscheidung, die ein neuer offener Punkt wegnahm. */
  const missed = ref<Asked>()
  // Eigene IDs für den stillen Start ohne Startfeld und ohne weiteren Dialog.
  let requestId = Number.MIN_SAFE_INTEGER
  async function startRework(ticket: Ticket, linkedChat: boolean): Promise<Receipt['session']> {
    const template = templates.builtinTemplates.find((entry) => entry.id === 'nacharbeit')
    if (!template) return 'failed'
    try {
      const choices = await api.newSession.choices()
      const { name, subject } = await templates.forSession(ticket)
      let prompt = templates.fillTemplate(template.prompt, subject)
      if (linkedChat) {
        const chat = await readHandoffChat(ticket)
        if (!chat) return 'failed'
        prompt += '\n\n' + m().workflow.handoff.context + '\n' + JSON.stringify(chat)
      }
      const worktree = ticket.worktree ? { kind: 'existing' as const, path: ticket.worktree } : undefined
      const result = await api.newSession.start({
        requestId: ++requestId,
        request: { ...choices, folder: '', name, prompt, worktree, remember: false }
      })
      if (!result.ok) return 'failed'
      const linked = await writes.writeLink({ path: ticket.path, sessionId: result.sessionId }).catch(() => false)
      return linked ? 'started' : 'unlinked'
    } catch {
      return 'failed'
    }
  }

  function refusal(write: Exclude<TicketWriteResult, { kind: 'saved' }>) {
    const { delivery, ticket: labels } = m().workflow
    if (write.kind === 'changed') {
      if (write.ticket) writes.replaceTicket(write.ticket)
      return labels.conflict
    }
    if (write.kind === 'failed') return labels.writeFailed(fileProblemMessage(write))

    if (write.reason === 'gone') return delivery.overlap
    if (write.reason === 'limit') return delivery.large
    return labels.refused[write.reason]
  }
  async function beginSelected({ ticket, notes, action }: Submission) {
    if (action.kind !== 'return') return false
    const selected = new Set(action.selected)
    // Die Übergabe selbst hat jede übernommene Fassung genau einmal erhöht.
    const targets = notes.filter((n) => selected.has(n.id)).map((n) => ({ id: n.id, version: n.version + 1 }))
    if (!targets.length) return true
    try {
      const result = await api.workflow.changeReviewNotes({ path: ticket.path, change: { kind: 'begin', targets } })
      return !('reason' in result)
    } catch {
      return false
    }
  }

  function record(input: Submission, ticket: Ticket, handedOff: boolean) {
    const { action, stand, warnings } = input
    const { path } = ticket
    const start = input.start && action.kind === 'return' && handedOff
    const receipt: Receipt = {
      kind: action.kind,
      comment: action.kind === 'return' ? commentItems(ticket.comments).at(-1) : undefined,
      time: Date.now(),
      stand,
      warnings,
      handedOff,
      session: start ? 'pending' : 'none'
    }
    receipts.set(path, receipt)
    writes.replaceTicket(ticket)
    if (start) void followRework(input, ticket, receipt)
  }
  /** Startet die Nacharbeit, ohne das Ticket zu sperren: Der Start kann hängen. */
  async function followRework(input: Submission, ticket: Ticket, receipt: Receipt) {
    const { action } = input
    const { path } = ticket
    const session = await startRework(ticket, action.kind === 'return' && !!action.handoff?.chat)
    const changed = session === 'failed' || (await beginSelected(input))
    // Eine neue Runde hat die Quittung schon gelöscht; die späte Antwort gehört nicht zu ihr.
    if (receipts.get(path) === receipt)
      receipts.set(path, { ...receipt, session: changed || session === 'unlinked' ? session : 'statusFailed' })
    input.started?.()
  }
  async function submit(input: Submission) {
    const { ticket, action, notes } = input
    const { path, hash } = ticket
    const { delivery, ticket: labels } = m().workflow
    if (busy.value.has(path) || writes.isBusy(path)) return labels.saving
    busy.value.add(path)
    const ending = drafts.deciding(ticket)
    try {
      const { write, handedOff, revisionChanged, chatPending } = await api.workflow.decide({
        review: input.review,
        confirmed: input.confirmed,
        path,
        hash,
        action,
        notes: notes.map(({ id, version }) => ({ id, version }))
      })
      endDraft(ending, write)
      if (revisionChanged) return delivery.stateChanged
      if (chatPending) return delivery.chatPending
      if (write.kind !== 'saved') return refusal(write)
      record(input, write.ticket, handedOff)
      return undefined
    } catch {
      ending.unclear()
      return delivery.failed
    } finally {
      busy.value.delete(path)
    }
  }
  return { busy, receipts, asking, missed, submit, ...quickActions(receipts, busy.value) }
})
