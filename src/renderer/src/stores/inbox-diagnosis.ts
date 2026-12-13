import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import { api } from '../app/api'
import type { DiagnosisAction, DiagnosisSummary } from '../../../shared/agent-inbox/diagnosis'
import { inbox } from '../../../shared/contract/inbox'
import { inboxRequest } from '../agent-inbox/ipc'

export const useInboxDiagnosis = defineStore('inbox-diagnosis', () => {
  const busy = ref(false)
  const failed = ref(false)
  const report = shallowRef<DiagnosisSummary>()
  async function run(action: DiagnosisAction) {
    if (busy.value) return
    busy.value = true
    const unavailable = { reason: 'unavailable' } as const
    const result = await inboxRequest(inbox.diagnose.input, action, api.inbox.diagnose, {
      invalid: unavailable,
      failed: unavailable
    })
    failed.value = 'reason' in result
    report.value = 'value' in result ? result.value : undefined
    busy.value = false
  }
  return { run, busy, failed, report }
})
