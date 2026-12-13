import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import { followValue } from '../../../shared/contract/follow-value'
import type { DeferralSnapshot, InboxHit } from '../../../shared/agent-inbox/inbox-search'

export const useInboxDeferrals = defineStore('inbox-deferrals', () => {
  const snapshot = shallowRef<DeferralSnapshot>({ revision: 0, entries: {} })
  const ready = ref(false)
  const entries = computed(() => snapshot.value.entries)
  const follow = followOnce(() => {
    ready.value = false
    snapshot.value = { revision: 0, entries: {} }
    return [
      followValue(
        api.inbox.onDeferralsChanged,
        api.inbox.deferrals,
        (value) => {
          snapshot.value = value
          ready.value = true
        },
        {
          revision: (value) => value.revision,
          onError: () => {
            ready.value = true
          }
        }
      )
    ]
  })
  return { entries, ready, follow }
})

export const useInboxSearch = defineStore('inbox-search', () => {
  const hits = shallowRef<InboxHit[]>([])
  const failed = ref(false)
  const pending = ref(false)
  let sequence = 0
  async function run(query: string) {
    const current = ++sequence
    failed.value = false
    pending.value = !!query
    if (!query) {
      hits.value = []
      return
    }
    try {
      const next = await api.inbox.search({ query })
      if (current === sequence) hits.value = next
    } catch {
      if (current === sequence) {
        hits.value = []
        failed.value = true
      }
    } finally {
      if (current === sequence) pending.value = false
    }
  }
  return { run, hits, failed, pending }
})
