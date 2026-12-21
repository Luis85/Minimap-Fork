/**
 * Die Rückmeldung des Threads (cli-aufrufe/28): Codex muss `approvalPolicy` und `sandbox` genau so zurückmelden, wie
 * der Aufrufkatalog sie setzt (`CODEX_THREAD_ANSWER`); eine andere Antwort bricht ab wie vor dem Umzug.
 */
import { expect, it } from 'vitest'
import { bind } from '@src/main/adapters/codex/runtime'
import type { Rpc } from '@src/main/adapters/codex/rpc'
import { CODEX_THREAD_ANSWER } from '@src/shared/cli-calls/codex'

const cwd = 'C:/code'
const thread = { id: 'thread', modelProvider: 'openai_chatgpt_plan' }

function rpcAnswering(answer: object): Rpc {
  const fake: Pick<Rpc, 'call' | 'claim'> = {
    call: async () => ({ value: answer }),
    claim: async () => true
  }
  return fake as Rpc
}

it('bindet den Thread nur mit der Rückmeldung aus dem Katalog', async () => {
  expect(await bind(rpcAnswering({ cwd, ...CODEX_THREAD_ANSWER, thread }), cwd)).toEqual({ value: 'thread' })
})

it.each([
  { approvalPolicy: 'on-request' },
  { sandbox: { type: 'workspaceWrite', networkAccess: false } },
  { sandbox: { type: 'readOnly', networkAccess: true } }
])('bricht mit einer anderen Rückmeldung ab: %j', async (other) => {
  expect(await bind(rpcAnswering({ cwd, ...CODEX_THREAD_ANSWER, ...other, thread }), cwd)).toEqual({
    reason: 'invalid-result'
  })
})
