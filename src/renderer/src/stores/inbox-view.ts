import { defineStore } from 'pinia'
import { computed, shallowRef, ref } from 'vue'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import {
  initialMemory,
  changeMemory,
  type MemoryChange,
  type InboxPreferences
} from '../../../shared/agent-inbox/view-memory'
import type { MigrationCommand, MigrationResult } from '../../../shared/agent-inbox/migration'

export const useInboxViewStore = defineStore('inbox-view', () => {
  const state = shallowRef(initialMemory())
  const ready = ref(false)
  const failed = ref(false)
  const seen = computed(() => new Set(state.value.seen))
  const pinned = computed(() => new Set(state.value.pinned))
  const preferences = computed(() => state.value.preferences)
  const follow = followOnce(() => {
    let live = true
    const changes: MemoryChange[] = []
    state.value = initialMemory()
    ready.value = false
    failed.value = false
    const stop = api.inbox.onViewChanged((change) => {
      if (!ready.value) changes.push(change)
      else state.value = changeMemory(state.value, change)
    })
    void api.inbox
      .viewMemory()
      .catch(() => initialMemory())
      .then((memory) => {
        if (!live) return
        state.value = changes.reduce(changeMemory, memory)
        ready.value = true
      })
    return [
      stop,
      () => {
        live = false
      }
    ]
  })
  function update(change: MemoryChange) {
    state.value = changeMemory(state.value, change)
    void api.inbox
      .updateView(change)
      .then((ok) => {
        failed.value = !ok
      })
      .catch(() => {
        failed.value = true
      })
  }
  function configure(change: Partial<InboxPreferences>) {
    update({ kind: 'preferences', value: { ...preferences.value, ...change } })
  }
  function mark(ids: string[], read: boolean) {
    if (ids.length) update({ kind: 'read', ids, read })
  }
  async function archiveInactive(visible: string | null) {
    if (!state.value.archiveDays) return
    await api.inbox.archiveInactive(visible).catch(() => {
      failed.value = true
    })
  }
  async function migrate(command: MigrationCommand): Promise<MigrationResult> {
    try {
      return await api.inbox.migrate(command)
    } catch {
      return { reason: 'unavailable' }
    }
  }
  return { state, ready, failed, seen, pinned, preferences, follow, configure, mark, update, migrate, archiveInactive }
})
