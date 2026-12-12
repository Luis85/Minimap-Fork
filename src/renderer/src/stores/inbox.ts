import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
import type { InboxSnapshot } from '../../../shared/agent-inbox/model'
import type {
  InboxProfileOpenResult,
  InboxProfileWrite,
  InboxProfileWriteResult
} from '../../../shared/agent-inbox/profile-edit'
import { inbox } from '../../../shared/contract/inbox'
import { inboxRequest, inboxWriteRefusals } from '../agent-inbox/ipc'
import { followValue } from '../../../shared/contract/follow-value'
import { useInboxDeferrals } from './inbox-deferrals'
import { useInboxViewStore } from './inbox-view'
import { inboxRows, matchesFilter } from '../agent-inbox/threads'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'

const empty: InboxSnapshot = { revision: 0, baseline: 0, threads: [], profiles: [], diagnostics: [] }

export const useInboxStore = defineStore('inbox', () => {
  const snapshot = shallowRef<InboxSnapshot>(empty)
  const unavailable = shallowRef(false)
  const memory = useInboxViewStore()
  const reminders = useInboxDeferrals()
  const profiles = computed(() => snapshot.value.profiles)
  const rows = computed(() => inboxRows(snapshot.value, memory.seen))
  const openCount = computed(() => rows.value.filter((row) => matchesFilter(row, 'all')).length)
  const loaded = shallowRef(false)

  const follow = followOnce(() => {
    snapshot.value = empty
    memory.follow()
    reminders.follow()
    unavailable.value = false
    loaded.value = false
    return [
      followValue(
        api.inbox.onChanged,
        api.inbox.list,
        (value) => {
          snapshot.value = value
          unavailable.value = false
          loaded.value = true
        },
        {
          revision: ({ revision }) => revision,
          onError: () => {
            unavailable.value = true
            loaded.value = true
          }
        }
      )
    ]
  })

  function openProfile(id: string): Promise<InboxProfileOpenResult> {
    return inboxRequest(inbox.openProfile.input, { id }, api.inbox.openProfile, inboxWriteRefusals)
  }

  function saveProfile(command: InboxProfileWrite): Promise<InboxProfileWriteResult> {
    return inboxRequest(inbox.saveProfile.input, command, api.inbox.saveProfile, inboxWriteRefusals)
  }

  return { snapshot, unavailable, loaded, profiles, rows, openCount, follow, openProfile, saveProfile }
})
