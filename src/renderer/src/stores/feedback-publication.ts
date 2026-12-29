/** Begonnener Versand nach Dialogwechsel oder ausgebliebener IPC-Bestätigung (release/08). */
import { watch, type ShallowRef } from 'vue'
import { refOf, type FeedbackDraft } from '../../../shared/feedback'
import { api } from '../app/api'
import { m } from '../composables/use-i18n'
import { receiveNotice } from '../frame/window-notices'
import { answer, confirmed, type createLocalFeedback } from './feedback-drafts'
import type { createFeedbackDialog } from './feedback-recovery'

type Reply = Awaited<ReturnType<typeof api.feedback.publish>> | { reason: string }
type Selection = {
  notice: ShallowRef<string | undefined>
  select: (id: string) => Promise<boolean>
  available: () => boolean
  unread: () => boolean
  approved: () => (() => void) | undefined
}

export function createFeedbackPublication(
  local: ReturnType<typeof createLocalFeedback>,
  dialog: ReturnType<typeof createFeedbackDialog>,
  selection: Selection
) {
  function showsAttempt(row: FeedbackDraft) {
    const current = local.draft.value
    if (current?.id !== row.id || local.receipt.value || !selection.available()) return false
    // Der gesicherte Versuch folgt der Zustimmung. Nach einem Lesefehler steht noch der Entwurf im Fenster.
    if (selection.unread()) return current.revision === row.revision
    return current.status.kind === 'unclear' && current.revision === row.revision + 1
  }

  /** Eine alte Antwort ist nur Anlass zum Nachlesen. Sie darf keine spätere Auswahl ersetzen. */
  async function reread(row: FeedbackDraft, here: number, reply: Reply) {
    if (here !== dialog.session || !showsAttempt(row)) return
    const previous = selection.notice.value
    if (!(await selection.select(row.id)) || here !== dialog.session) return
    const current = local.draft.value
    if (previous === 'feedback-gone') selection.notice.value = previous
    else if ('reason' in reply && current?.status.kind === 'draft' && current.revision === row.revision + 2) {
      selection.notice.value = reply.reason
    }
  }

  function latePost(row: FeedbackDraft, reply: Reply) {
    if ('reason' in reply && reply.reason === 'unconfirmed') return
    const here = dialog.session
    const explain = selection.approved()
    async function checkReceipt() {
      await reread(row, here, reply)
      if (!('value' in reply) || !reply.value.unsaved) return
      const { number } = reply.value.unsaved.issue
      const known = () => local.pendingIssues.value.some((entry) => entry.number === number)
      if (here === dialog.session && local.registration.value) {
        const current = local.draft.value
        if (current?.status.kind === 'published' && current.status.issue.number === number) return
        if (!known() && (await local.checkPending(row.id)) && !known()) return
        if (known() && here === dialog.session) {
          // Das Nachlesen gehört noch zur Auswahl, die den Abgang vorläufig erlaubt hat.
          explain?.()
          return
        }
      }
      // Nach dem Schließen fehlt die Rückfrage beim Beenden. Keine privaten Angaben im Fensterhinweis.
      receiveNotice({ message: m().feedback.lateReceipt })
    }
    // Eine laufende Auswahl oder das Nachlesen nach der Frist kann noch den alten Stand zurückgeben.
    if (dialog.activity.value && dialog.activity.value !== 'closing')
      watch(dialog.activity, checkReceipt, { once: true })
    else void checkReceipt()
  }

  async function publish(row: FeedbackDraft, token: string) {
    const sending = answer(() => api.feedback.publish({ ...refOf(row), token }))
    // Beim Senden können zwei gh-Aufrufe je 25 Sekunden brauchen.
    const result = await confirmed(() => sending, 60_000)
    if ('reason' in result && result.reason === 'unconfirmed') void sending.then((late) => latePost(row, late))
    return result
  }

  return { publish, latePost }
}
