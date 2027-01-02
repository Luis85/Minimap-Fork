import { onScopeDispose, ref, shallowRef } from 'vue'
import type { QuickRequest } from '../../../shared/contract/workflow-review'
import { api } from '../app/api'
import type { Receipt } from './review-actions'
import { useReturnDraftsStore } from './return-drafts'
import { useWorkflowStateStore } from './workflow-state'
import { useWorkflowWritesStore } from './workflow-writes'

type Undo = { path: string; hash: string; title: string; expiresAt: number; token: string }
type Reason = 'changed' | 'expired' | 'failed' | 'confirm'

/** Fenstereigener Teil des Entscheidungsstores. Der Zeitgeber überlebt den Wechsel zum nächsten Ticket. */
export function quickActions(receipts: Map<string, Receipt>, busy: Set<string>) {
  const writes = useWorkflowWritesStore()
  const board = useWorkflowStateStore()
  const drafts = useReturnDraftsStore()
  const undoable = shallowRef<Undo>()
  const undoReason = ref<Reason>()
  const undoing = ref(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  function clear() {
    clearTimeout(timer)
    undoable.value = undefined
  }
  onScopeDispose(clear)
  async function quick(input: QuickRequest, stand: string) {
    const { path } = input
    if (undoing.value || busy.has(path) || writes.isBusy(path)) return false
    busy.add(path)
    const worktree = board.tickets.find((ticket) => ticket.path === path)?.worktree
    const ending = drafts.deciding({ path, worktree })
    try {
      const reply = await api.workflow.quickAccept(input)
      if ('reason' in reply) {
        ending.refused()
        return false
      }
      ending.saved()
      const { ticket, token, expiresAt } = reply
      clear()
      undoReason.value = undefined
      undoable.value = { path, hash: ticket.hash, title: '#' + ticket.number + ' ' + ticket.title, token, expiresAt }
      timer = setTimeout(clear, Math.max(0, expiresAt - Date.now()))
      receipts.set(path, {
        kind: 'accept',
        quick: true,
        time: Date.now(),
        stand,
        warnings: [],
        handedOff: true,
        session: 'none'
      })
      writes.replaceTicket(ticket)
      return true
    } catch {
      ending.unclear()
      return false
    } finally {
      busy.delete(path)
    }
  }
  async function undoQuick() {
    const item = undoable.value
    if (!item || undoing.value || Date.now() >= item.expiresAt) return false
    undoing.value = true
    try {
      const restore = board.beginUndo(item.path, item.hash)
      const result = await api.workflow.undoQuick(item.token)
      if ('reason' in result) {
        undoReason.value = result.reason
        return false
      }
      restore(result.ticket)
      receipts.delete(item.path)
      return true
    } catch {
      undoReason.value = 'failed'
      return false
    } finally {
      clear()
      undoing.value = false
    }
  }
  return { undoable, undoing, undoReason, quick, undoQuick }
}
