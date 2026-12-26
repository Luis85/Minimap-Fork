import { it, expect, vi } from 'vitest'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { routeHarness } from '@tests/support/route-harness'
import type { AgentProvider } from '@src/main/ports/agent-provider'
import { boardParts, boardServicesOver, servicesOf } from '@tests/fakes/agent-board'
import { windowOperations } from '@tests/support/window-operations'
import { memoryFiles } from '@tests/fakes/memory-files'
import { fakePage } from '@tests/fakes/connection'
import { absolutePath } from '@src/shared/brands'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import { ConnectionScope } from '@src/main/page/connection-scope'
import type { TurnInput, TurnEvent } from '@src/shared/agent-provider'
import { routeWorkflowAssistant } from '@src/main/ipc/routes/workflow-assistant'
import { workflowAssistant } from '@src/shared/contract/workflow-assistant'

it('bindet die einmalige Freigabe und Lesesession an das Projekt des Absenders', async () => {
  const root = absolutePath('/a')
  const page = fakePage(5)
  const scope = new ConnectionScope(vi.fn())
  const message = vi.fn(async () => 1)
  const started = vi.fn()
  const files = memoryFiles({ '.claude/skills/review/SKILL.md': '# Review' })
  const provider: AgentProvider = {
    id: 'local',
    authStatus: async () => 'signed-in',
    turns: {
      async *startTurn(input: TurnInput): AsyncGenerator<TurnEvent> {
        started()
        expect(input.cwd).toBe(root)
        yield { kind: 'started' }
        yield { kind: 'session-bound', sessionId: input.session.id }
        yield { kind: 'text-delta', text: 'Entwurf' }
        yield {
          kind: 'result',
          decision: {
            kind: 'reply',
            body: JSON.stringify({ changes: [{ kind: 'task', type: 'prompt', name: 'Test', skill: 'review' }] })
          }
        }
      }
    }
  } as AgentProvider
  const runtime = {
    provider,
    lease: async <T>(_id: string, work: () => Promise<T>) => work(),
    promptText: catalogueTexts('en')
  }
  const registry = { environmentOf: () => ({ name: 'Test', path: root }) }
  const services = servicesOf(boardServicesOver({ ...boardParts(files), assistant: runtime }))
  const { call } = routeHarness<Page>((router) =>
    routeWorkflowAssistant(router, {
      ...runtime,
      registry,
      scopeOf: () => scope,
      dialog: { message },
      operations: windowOperations(services, registry as never, () => scope)
    })
  )
  const request = {
    mode: 'draft' as const,
    instructions: 'Erzeuge einen Ablauf',
    definition: { id: 'd', name: 'Test', nodes: [], lanes: [], flows: [] }
  }
  const ask = () => call(workflowAssistant.ask, request, page)
  expect(await ask()).toMatchObject({ changes: [{ unresolved: [] }] })
  expect(message).toHaveBeenCalledWith(page, expect.objectContaining({ defaultId: 0, cancelId: 0 }))
  message.mockImplementationOnce(async () => {
    scope.dispose()
    return 1
  })
  expect(await ask()).toEqual({ reason: 'denied' })
  expect(started).toHaveBeenCalledOnce()
})
