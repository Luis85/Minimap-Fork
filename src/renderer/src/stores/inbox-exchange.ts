import { defineStore } from 'pinia'
import { api } from '../app/api'
import { inboxExchange } from '../../../shared/contract/inbox-exchange'
import type { ExchangeCommand, ExchangeResult } from '../../../shared/agent-inbox/exchange'
import { inboxRequest } from '../agent-inbox/ipc'

export const useInboxExchange = defineStore('inbox-exchange', () => {
  function run(command: ExchangeCommand): Promise<ExchangeResult> {
    return inboxRequest(inboxExchange.run.input, command, api.inboxExchange.run, {
      invalid: { reason: 'invalid' },
      failed: { reason: 'failed' }
    })
  }
  return { run }
})
