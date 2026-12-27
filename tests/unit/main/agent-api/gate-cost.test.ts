/**
 * Was das Tor einen Aufruf aus einem Fenster kostet (A26, agenten-zugriff/43): `view.show` abwechselnd direkt am Handler
 * und durch das Tor. Der Median der Unterschiede bleibt unter 5 ms; einzelne Aussetzer eines vollen Rechners ändern ihn
 * nicht, und gemessen liegt er um Größenordnungen darunter.
 */
import { expect, it } from 'vitest'
import { agentApiHandlers, createAgentApiGate } from '@src/main/agent-api'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import { de } from '@src/shared/i18n/de'
import { noServices } from '@tests/fakes/agent-board'
import { noCatalog } from '@tests/fakes/agent-catalog'
import { noProposals } from '@tests/fakes/autopilot-proposals'
import { windowlessCore } from '@tests/fakes/core-status'
import { noEcsModel } from '@tests/fakes/ecs-model'
import { fakeViewWindows, noShow } from '@tests/fakes/views'
import { fakeWindowCapture } from '@tests/fakes/window-capture'
import { owner, U } from '@tests/support/agent-api-example'
import { noChats } from '@tests/fakes/own-chat'

const WARM_UP = 200
const MEASURED = 1_000

it('das Tor kostet einen Aufruf aus dem Fenster im Median höchstens 5 ms', async () => {
  const { open, views } = fakeViewWindows()
  views.changed(open(1, U), { subject: { kind: 'file', entry: 'src/a.ts', line: 3 }, included: true })
  const handlers = agentApiHandlers({
    ...noShow,
    services: noServices,
    autopilots: noProposals,
    chats: noChats,
    catalog: noCatalog,
    views,
    capture: fakeWindowCapture().capture,
    ecsModel: noEcsModel,
    core: windowlessCore(),
    words: () => ({ page: de.sidebar.pageContext, status: de.status })
  })
  const access = { check: () => ({ reason: 'no-access' as const, askable: false }) }
  const gate = createAgentApiGate({ operations: KERNEL_OPERATIONS, handlers, access })
  const { scope, run } = handlers['view.show']
  const { signal } = new AbortController()

  const direct = async () => {
    const request = { caller: owner, input: {}, signal }
    const target = await scope(request)
    if ('reason' in target) return target
    return run({ ...request, scope: target })
  }
  const throughGate = () => gate.forWindow.answer({ operation: 'view.show', caller: owner, input: {} })
  const timed = async (call: () => Promise<object>) => {
    const from = performance.now()
    const answer = await call()
    const took = performance.now() - from
    expect(answer).toHaveProperty('ok', true)
    return took
  }

  const costs: number[] = []
  for (let round = -WARM_UP; round < MEASURED; round += 1) {
    const plain = await timed(direct)
    const gated = await timed(throughGate)
    if (round >= 0) costs.push(gated - plain)
  }
  costs.sort((a, b) => a - b)
  const [median, p95] = [costs[MEASURED / 2]!, costs[MEASURED * 0.95]!]
  expect(median, `Median ${median} ms, p95 ${p95} ms`).toBeLessThan(5)
  // Genug für alle Aufrufe über der Grenze: Dann nennt der Test den Median, nicht eine Zeitüberschreitung.
}, 30_000)
