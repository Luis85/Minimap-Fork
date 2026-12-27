import { expect, it } from 'vitest'
import { geminiTurns } from '@src/main/adapters/gemini-provider/turns'
import type { AgentTurns } from '@src/main/ports/agent-provider'
import { prepareSingle } from '@src/main/sessions/single-prompt'
import { absolutePath } from '@src/shared/brands'
import { agyCalls } from '@tests/fakes/agy-calls'
import { decides, fakeCodexTurnServer } from '@tests/fakes/codex-turn-server'
import { sid } from '@tests/fakes/session-id'

const cwd = absolutePath('C:/Repo/Projekt')
const promptText = () => 'SECRET'
async function run(turns: AgentTurns) {
  const request = {
    cwd,
    threadId: 'thread',
    agentId: 'agent',
    deliveryId: 'delivery',
    runId: 'run',
    session: { kind: 'new' as const, id: sid('11111111-1111-4111-8111-111111111111') },
    prompt: 'Auftrag',
    capabilityProfile: 'read-only' as const,
    deadline: Date.now() + 60_000
  }
  const plan = prepareSingle(() => ({ limits: {}, patterns: ['SECRET'] }))(cwd, cwd, request.prompt)
  if ('reason' in plan) throw new Error(plan.reason)
  for await (const _ of turns.startTurn(request, new AbortController().signal, plan.harness));
  expect(plan.interventions).toEqual(['redacted'])
}

it('schwärzt beim Codex-Turn auch den nachträglich ergänzten Entscheidungstext', async () => {
  const server = fakeCodexTurnServer({ model: decides({ kind: 'no_reply' }) })
  await run(server.turns({ promptText }))
  expect(server.paramsOf('turn/start')[0]).toMatchObject({ input: [{ text: '██████\n\nAuftrag' }] })
})

it('schwärzt beim Gemini-Turn auch den Entscheidungstext im Programmargument', async () => {
  const args: string[] = []
  const calls = agyCalls({}, async (_bin, argv) => {
    args.push(...argv)
    return { exitCode: 0, stderr: '' }
  })
  await run(geminiTurns({ calls, access: async () => 'signed-in', promptText }))
  expect(args).toContain('--print=██████\n\nAuftrag')
})
