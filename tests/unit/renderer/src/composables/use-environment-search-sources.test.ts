import { createPinia, setActivePinia } from 'pinia'
import { effectScope } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { contract } from '@src/shared/contract'
import { useEnvironmentSearchSources } from '@src/renderer/src/composables/use-environment-search-sources'
import type { SearchHit } from '@src/renderer/src/search/app-search'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { useInboxStore } from '@src/renderer/src/stores/inbox'
import { useSidebarStore } from '@src/renderer/src/stores/sidebar'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useWorktreeGroupStore } from '@src/renderer/src/stores/worktree-group'
import { useWorktreesStore } from '@src/renderer/src/stores/worktrees'
import type { Environment } from '@src/shared/environment'
import type { WorktreeView } from '@src/shared/git/worktrees'
import type { InboxSnapshot } from '@src/shared/agent-inbox/model'
import { message, snapshot } from '@tests/fakes/inbox-snapshot'
import { fakeApi } from '../../../api-module'

/** Die Inbox folgt; ihr erster Stand kommt erst mit `answer`. */
function inboxLoading() {
  setActivePinia(createPinia())
  let answer!: (value: InboxSnapshot) => void
  const api = fakeApi()
  api.inbox.list.mockReturnValueOnce(new Promise<InboxSnapshot>((resolve) => (answer = resolve)))
  // Der Index der Inbox im Hauptprozess (suche/10): ein Treffer je Nachricht des Stands.
  api.answer(contract.inbox.search, () =>
    useInboxStore().snapshot.threads.flatMap(({ id, messages }) =>
      messages.map((entry) => ({ threadId: id, messageId: entry.id, excerpt: entry.body }))
    )
  )
  const scope = effectScope()
  scope.run(() => useInboxStore().follow())
  const sources = useEnvironmentSearchSources()
  const search = (id: string, query: string) =>
    sources.find((source) => source.id === id)!.search(query, new AbortController().signal)
  return { answer, scope, search }
}

const names = (hits: readonly SearchHit[]) => hits.map(({ id }) => id)

describe('useEnvironmentSearchSources: Chats (suche/03, suche/08)', () => {
  it('eine Suche vor dem ersten Stand der Inbox wartet auf ihn und findet den Chat', async () => {
    const { answer, scope, search } = inboxLoading()
    const chats = search('chats', 'Rückfrage')
    const text = search('chat-text', 'Nachricht')
    expect(chats).toBeInstanceOf(Promise)
    const data = snapshot([message(1, { body: 'Nachricht eins' })])
    answer(data)
    await flushPromises()
    expect(names(await chats)).toEqual([data.threads[0]!.id])
    expect((await text).length).toBeGreaterThan(0)
    // Mit dem Stand antwortet die Quelle wieder sofort.
    expect(names(search('chats', 'Rückfrage') as SearchHit[])).toEqual([data.threads[0]!.id])
    scope.stop()
  })

  it('fällt die Inbox aus oder endet ihr Folgen, wartet die Suche nicht weiter', async () => {
    const first = inboxLoading()
    const pending = first.search('chats', 'Rückfrage')
    first.scope.stop()
    expect(await pending).toEqual([])

    setActivePinia(createPinia())
    fakeApi().inbox.list.mockRejectedValueOnce(new Error('weg'))
    const scope = effectScope()
    scope.run(() => useInboxStore().follow())
    const failed = useEnvironmentSearchSources()
      .find(({ id }) => id === 'chats')!
      .search('Rückfrage', new AbortController().signal)
    await flushPromises()
    expect(await failed).toEqual([])
    scope.stop()
  })
})

describe('useEnvironmentSearchSources: Worktrees (suche/03, M15 Ticket 74)', () => {
  it('ein Treffer öffnet die Ansicht und die aufgeklappte Gruppe unter Arbeitsstände mit Fokus auf seiner Zeile (S-05)', async () => {
    setActivePinia(createPinia())
    const api = fakeApi()
    api.app.environment.mockResolvedValue({ path: '/projekte/demo', name: 'demo' } as Environment)
    await useEnvironmentStore().load()
    const worktrees = useWorktreesStore()
    worktrees.support = 'git'
    worktrees.worktrees = [{ path: '/projekte/demo.worktrees/karte', branch: 'karte' } as WorktreeView]
    useWorktreeGroupStore().open = false
    const source = useEnvironmentSearchSources().find(({ id }) => id === 'worktrees')!
    const hits = await source.search('karte', new AbortController().signal)
    source.open(
      hits.find(({ id }) => id !== '\0main')!,
      'here'
    )
    await flushPromises()
    expect(useSidebarStore().areaOf('/projekte/demo')).toBe('workContexts')
    expect(useWorktreeGroupStore().open).toBe(true)
    expect(useViewStore().worktree).toEqual({ path: '/projekte/demo.worktrees/karte' })
    // Die Gruppe nimmt den Wunsch an, die Zeile dieses Worktrees zu fokussieren (`WorktreeGroup.vue`).
    expect(useWorktreeGroupStore().focusRequest).toEqual({ path: '/projekte/demo.worktrees/karte' })
  })
})
