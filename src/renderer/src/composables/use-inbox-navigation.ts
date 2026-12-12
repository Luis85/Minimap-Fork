import { computed, nextTick, ref, watch, type Ref } from 'vue'
import { nameOf, type InboxRow, type InboxFilter } from '../agent-inbox/threads'
import { inboxLists, type ListRow } from '../agent-inbox/lists'
import { currentLocale, useMessages } from './use-i18n'
import { useInboxReferences } from './use-inbox-references'
import { useInboxStore } from '../stores/inbox'
import { useInboxViewStore } from '../stores/inbox-view'
import { useInboxAttentionStore } from '../stores/inbox-attention'
import { useInboxDelivery } from '../stores/inbox-delivery'
import type { InboxPreferences } from '../../../shared/agent-inbox/view-memory'

interface Conversation {
  focusHeading(): void
  focusMessage(id: string): Promise<void>
  end(): void
}

export function useInboxNavigation(root: Ref<HTMLElement | null>, conversation: Ref<Conversation | null>) {
  const inbox = useInboxStore()
  const memory = useInboxViewStore()
  const attention = useInboxAttentionStore()
  const delivery = useInboxDelivery()
  const references = useInboxReferences()
  const t = useMessages()
  const ready = computed(() => inbox.loaded && memory.ready)
  const state = computed(() => memory.preferences)
  const lists = computed(() =>
    inboxLists(
      inbox.rows,
      attention.items,
      delivery.snapshot.deliveries,
      delivery.snapshot.pausedThreads,
      memory.pinned
    )
  )
  const filter = computed<InboxFilter>(() => state.value.filter ?? (lists.value.needs.length ? 'needs' : 'all'))
  const query = computed(() => state.value.search.trim().toLocaleLowerCase(currentLocale()))
  function matchesSearch({ thread }: InboxRow): boolean {
    if (!query.value) return true
    const fields = [
      thread.title,
      ...thread.participants.map((id) => nameOf(id, inbox.profiles, t.value.inbox.owner)),
      ...thread.references.map(references.searchLabel),
      ...thread.messages.flatMap(({ references: links }) => links.map(references.searchLabel))
    ]
    return fields.some((field) => field.toLocaleLowerCase(currentLocale()).includes(query.value))
  }
  const visible = computed(() => lists.value[filter.value].filter(matchesSearch))
  const selection = computed(() => {
    const { selected, action } = state.value
    const exact = visible.value.find((row) => row.key === (action ?? selected))
    if (exact) return exact
    const previous = inbox.rows.find((row) => row.thread.id === selected)
    if (previous && !query.value && (previous.thread.lifecycle === 'archived') === (filter.value === 'archive'))
      return { ...previous, key: selected! }
    return visible.value[0]
  })
  const diagnostics = computed(() =>
    filter.value === 'all'
      ? inbox.snapshot.diagnostics.filter(
          ({ kind, entry }) => kind !== 'profile' && entry.toLocaleLowerCase(currentLocale()).includes(query.value)
        )
      : []
  )
  const newChat = ref(false)
  function created(id: string) {
    memory.configure({
      tab: 'messages',
      filter: 'all',
      search: '',
      selected: id,
      action: null,
      conversation: true,
      details: false
    })
    newChat.value = false
  }
  function changeFilter(next: InboxFilter, search = '') {
    memory.configure({
      filter: next,
      search,
      selected: null,
      action: null,
      conversation: false,
      details: false,
      listTop: 0
    })
    void nextTick(() => {
      const list = root.value?.querySelector('.chat-list')
      if (list) list.scrollTop = 0
    })
  }
  function switchTab(tab: InboxPreferences['tab']) {
    memory.configure({ tab })
  }
  async function select(row: ListRow) {
    const same = state.value.selected === row.thread.id
    memory.configure({
      tab: 'messages',
      selected: row.thread.id,
      action: row.action?.id ?? null,
      conversation: true,
      details: same && state.value.details
    })
    await nextTick()
    if (row.target) await conversation.value?.focusMessage(row.target)
    else if ((root.value?.clientWidth ?? 0) < 800) conversation.value?.focusHeading()
  }
  async function back() {
    memory.configure({ details: false, conversation: false })
    await nextTick()
    const current = root.value?.querySelector<HTMLElement>('.chat-item[aria-current="true"]')
    const search = root.value?.querySelector<HTMLElement>('.search')
    ;(current ?? search)?.focus({ preventScroll: true })
  }
  async function details() {
    memory.configure({ details: !state.value.details })
    await nextTick()
    const selector = state.value.details ? '.thread-details button' : '.conversation button[aria-expanded]'
    root.value?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true })
  }
  watch(
    [ready, () => attention.target, () => inbox.rows],
    async ([loaded, target, rows]) => {
      if (!loaded) return
      if (target) {
        const row = rows.find(({ thread }) => thread.id === target.threadId)
        if (!row?.thread.messages.some((m) => m.id === target.messageId)) return
        attention.acknowledge(target)
        memory.configure({
          tab: 'messages',
          filter: 'needs',
          search: '',
          action: target.id,
          selected: target.threadId,
          conversation: true,
          details: false
        })
        await nextTick()
        await conversation.value?.focusMessage(target.messageId)
      } else if (!state.value.filter) {
        memory.configure({ filter: filter.value })
      }
    },
    { immediate: true }
  )
  return {
    ready,
    state,
    filter,
    selection,
    lists,
    visible,
    diagnostics,
    newChat,
    created,
    changeFilter,
    switchTab,
    select,
    back,
    details
  }
}

export function inboxShortcut(event: KeyboardEvent): string | undefined {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey) return
  const target = event.target
  if (
    !(target instanceof HTMLElement) ||
    target.closest('dialog,input,textarea,select,[contenteditable=true],[role=menu]')
  )
    return
  if (event.ctrlKey || event.metaKey) {
    const key = event.key.toLowerCase()
    if (key === 'n' || key === 'f') return key
    return
  }
  if (['ArrowDown', 'ArrowUp', 'j', 'k', 'Escape', 'End'].includes(event.key)) return event.key
}
