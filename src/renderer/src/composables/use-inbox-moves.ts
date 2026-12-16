import { nextTick } from 'vue'
import type { InboxFilter, InboxRow } from '../agent-inbox/threads'
import type { ListRow } from '../agent-inbox/lists'
import type { InboxPreferences } from '../../../shared/agent-inbox/view-memory'
import { inboxShortcut } from './use-inbox-navigation'

interface MovesInputs {
  root: () => HTMLElement | null
  ready: () => boolean
  tab: () => InboxPreferences['tab']
  filter: () => InboxFilter
  rows: () => readonly InboxRow[]
  needs: () => readonly ListRow[]
  visible: () => readonly ListRow[]
  selected: () => string | undefined
}

/** Was die Tasten und Sprünge auslösen; die Komponente reicht Store und Navigation herein. */
export interface MovesServices {
  configure: (change: Partial<InboxPreferences>) => void
  changeFilter: (next: InboxFilter) => void
  select: (row: ListRow) => Promise<void>
  back: () => Promise<void>
  end: () => void
  create: () => void
}

/**
 * Tasten der Inbox-Ansicht im Reiter Chats und der Sprung zu einem Auftrag (technik/249):
 * Pfeile wandern durch die sichtbare Liste, j/k durch „Braucht dich“, Strg+F setzt den Fokus
 * in die Suche, Strg+N legt an, Escape geht zurück, Ende springt ans Ende des Chats.
 */
export function useInboxMoves(inputs: MovesInputs, services: MovesServices) {
  const query = <T extends HTMLElement>(selector: string) => inputs.root()?.querySelector<T>(selector)

  async function openJob(threadId: string, messageId: string) {
    const row = inputs.rows().find((entry) => entry.thread.id === threadId)
    const message = row?.thread.messages.find((entry) => entry.id === messageId)
    if (!row || !message) return
    services.changeFilter(row.thread.lifecycle === 'archived' ? 'archive' : 'all')
    await services.select({ ...row, key: threadId, target: messageId })
    if (message.schemaVersion === 2) return
    const block = Array.from(inputs.root()?.querySelectorAll<HTMLElement>('[data-inbox-message]') ?? []).find(
      (el) => el.dataset['inboxMessage'] === messageId
    )
    block?.querySelector<HTMLButtonElement>('.delivery-button')?.click()
  }

  async function focusSearch() {
    services.configure({ conversation: false, details: false })
    await nextTick()
    query<HTMLInputElement>('.search')?.select()
    query<HTMLInputElement>('.search')?.focus()
  }

  function focusRow() {
    if ((inputs.root()?.clientWidth ?? 0) >= 800) query('.chat-item[aria-current]')?.focus()
  }

  async function move(key: string) {
    const actions = ['j', 'k'].includes(key)
    const rows = actions ? inputs.needs() : inputs.visible()
    const index = rows.findIndex((row) => row.key === inputs.selected())
    const direction = ['k', 'ArrowUp'].includes(key) ? -1 : 1
    const next = rows[index + direction]
    if (!next) return
    if (actions && inputs.filter() !== 'needs') services.changeFilter('needs')
    await services.select(next)
    if (!next.target) focusRow()
  }

  /** Führt den Befehl einer Taste aus, wie ihn `inboxShortcut` liefert. */
  function run(command: string) {
    if (command === 'f') void focusSearch()
    else if (command === 'n') services.create()
    else if (command === 'Escape') void services.back()
    else if (command === 'End') services.end()
    else void move(command)
  }

  /** Tasten wirken nur im geladenen Reiter Chats. */
  function keydown(event: KeyboardEvent) {
    if (!inputs.ready() || inputs.tab() !== 'messages') return
    const command = inboxShortcut(event)
    if (!command) return
    event.preventDefault()
    run(command)
  }

  return { openJob, keydown, run }
}
