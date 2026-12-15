import { defineStore } from 'pinia'
import { ref, shallowReactive } from 'vue'
import { sessionName } from '../../../shared/workflow/prompt'
import type { Ticket } from '../../../shared/workflow/model'
import type { DecisionAction } from '../../../shared/workflow/review-write'
import type { ReviewSelection } from '../../../shared/workflow/return-history'
import type { ReviewNote } from '../../../shared/workflow/review-notes'
import { api } from '../app/api'
import { m } from '../composables/use-i18n'
import { fileProblemMessage } from '../errors/readable-error'
import { useWorkflowTemplatesStore } from './workflow-templates'
import { useWorkflowWritesStore } from './workflow-writes'

interface Submission {
  review?: ReviewSelection | undefined
  ticket: Ticket
  action: DecisionAction
  notes: ReviewNote[]
  start: boolean
  stand: string
  warnings: string[]
}
interface Receipt {
  kind: DecisionAction['kind']
  time: number
  stand: string
  warnings: string[]
  handedOff: boolean
  session: 'none' | 'pending' | 'started' | 'unlinked' | 'failed'
}
export const useReviewActionsStore = defineStore('review-actions', () => {
  const writes = useWorkflowWritesStore()
  const templates = useWorkflowTemplatesStore()
  const receipts = shallowReactive(new Map<string, Receipt>())
  const busy = ref(new Set<string>())
  // Eigene IDs für den stillen Start ohne Startfeld und ohne weiteren Dialog.
  let requestId = Number.MIN_SAFE_INTEGER
  async function startRework(ticket: Ticket): Promise<Receipt['session']> {
    const template = templates.builtinTemplates.find((entry) => entry.id === 'nacharbeit')
    if (!template) return 'failed'
    try {
      const choices = await api.newSession.choices()
      const prompt = templates.fillTemplate(template.prompt, templates.ticketSubject(ticket))
      const worktree = ticket.worktree ? { kind: 'existing' as const, path: ticket.worktree } : undefined
      const result = await api.newSession.start({
        requestId: ++requestId,
        request: { ...choices, folder: '', name: sessionName(ticket), prompt, worktree, remember: false }
      })
      if (!result.ok) return 'failed'
      const linked = await writes.writeLink({ path: ticket.path, sessionId: result.sessionId }).catch(() => false)
      return linked ? 'started' : 'unlinked'
    } catch {
      return 'failed'
    }
  }

  async function submit(input: Submission) {
    const { ticket, action, notes, stand, warnings } = input
    const { path, hash } = ticket
    const { delivery, ticket: labels } = m().workflow
    if (busy.value.has(path) || writes.isBusy(path)) return labels.saving
    busy.value.add(path)
    try {
      const { write, handedOff } = await api.workflow.decide({
        review: input.review,
        path,
        hash,
        action,
        notes: notes.map(({ id, version }) => ({ id, version }))
      })
      if (write.kind === 'changed') {
        if (write.ticket) writes.replaceTicket(write.ticket)
        return labels.conflict
      }
      if (write.kind === 'failed') return labels.writeFailed(fileProblemMessage(write))
      if (write.kind === 'refused') {
        if (write.reason === 'gone') return delivery.overlap
        if (write.reason === 'limit') return delivery.large
        return labels.refused[write.reason]
      }
      const start = input.start && action.kind === 'return' && handedOff
      const receipt: Receipt = {
        kind: action.kind,
        time: Date.now(),
        stand,
        warnings,
        handedOff,
        session: start ? 'pending' : 'none'
      }
      receipts.set(path, receipt)
      writes.replaceTicket(write.ticket)
      if (start) receipts.set(path, { ...receipt, session: await startRework(write.ticket) })
      return undefined
    } catch {
      return delivery.failed
    } finally {
      busy.value.delete(path)
    }
  }
  return { busy, receipts, submit }
})
