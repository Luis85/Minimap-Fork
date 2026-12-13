import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import { safeParse } from 'valibot'
import { roleReport, type RoleDifference } from '../../../shared/agent-inbox/role-review'
import { inbox } from '../../../shared/contract/inbox'
import { inboxRequest } from '../agent-inbox/ipc'
import { api } from '../app/api'

export const useInboxRoles = defineStore('inbox-roles', () => {
  const pending = shallowRef<RoleDifference[]>([])
  const failed = ref(false)
  const busy = ref(false)
  let refresh = false
  async function load(item?: RoleDifference) {
    if (busy.value) {
      if (!item) refresh = true
      return
    }
    busy.value = true
    const decision = item ? { id: item.after.profile.id, token: item.token, includeOpen: true } : undefined
    const failure = { reason: 'unavailable' } as const
    const response = await inboxRequest(
      inbox.reviewRoles.input,
      decision ? { decision } : {},
      (input) => api.inbox.reviewRoles(input),
      { invalid: failure, failed: failure }
    )
    const read = safeParse(roleReport, response)
    const result = read.success ? read.output : failure
    busy.value = false
    failed.value = 'reason' in result
    pending.value = 'value' in result ? result.value : []
    if (refresh) {
      refresh = false
      await load()
    }
  }
  return { pending, failed, busy, load }
})
