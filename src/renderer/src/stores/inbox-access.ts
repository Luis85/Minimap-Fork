import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { InboxAccessDecision, InboxAccessSnapshot } from '../../../shared/agent-inbox/access'
import type { InboxSetupCommand } from '../../../shared/agent-inbox/project-setup'
import { inboxAccess } from '../../../shared/contract/inbox-access'
import { inboxRequest } from '../agent-inbox/ipc'
import { api } from '../app/api'

export const useInboxAccess = defineStore('inbox-access', () => {
  const snapshot = shallowRef<InboxAccessSnapshot>()
  const busy = ref(false)
  const failed = ref(false)
  const failure = { reason: 'unavailable' } as const

  async function load(command?: InboxAccessDecision) {
    if (busy.value) return
    busy.value = true
    const result = command
      ? await inboxRequest(inboxAccess.decide.input, command, api.inboxAccess.decide, {
          invalid: failure,
          failed: failure
        })
      : await api.inboxAccess.list().catch(() => failure)
    snapshot.value = 'value' in result ? result.value : undefined
    failed.value = 'reason' in result
    busy.value = false
  }

  function setup(command: InboxSetupCommand) {
    return inboxRequest(inboxAccess.setup.input, command, api.inboxAccess.setup, { invalid: failure, failed: failure })
  }
  function configuration(verify: boolean) {
    return api.inboxAccess.configuration({ verify }).catch(() => failure)
  }
  return { snapshot, busy, failed, load, setup, configuration }
})
