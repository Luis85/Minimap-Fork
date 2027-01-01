/** Die Geräteansicht bleibt an das Angebot der Kern-Erweiterung gebunden (agenten-zugriff/53). */
import { expect, it, vi } from 'vitest'
import * as v from 'valibot'
import { agentApiHandlers, callerScope, createAgentApiGate, createContributedOperations } from '@src/main/agent-api'
import { lazyOperations } from '@src/main/ipc/plugins/core-operations'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import { de } from '@src/shared/i18n/de'
import { MCP_REPLY_MAX_BYTES } from '@src/shared/mcp/tool-content'
import { noServices } from '@tests/fakes/agent-board'
import { noCatalog } from '@tests/fakes/agent-catalog'
import { noProposals } from '@tests/fakes/autopilot-proposals'
import { windowlessCore } from '@tests/fakes/core-status'
import { noEcsModel } from '@tests/fakes/ecs-model'
import { noChats } from '@tests/fakes/own-chat'
import { fakeViewWindows, noShow } from '@tests/fakes/views'
import { fakeWindowCapture } from '@tests/fakes/window-capture'
import { follow, U } from '@tests/support/agent-api-example'

it('erreicht nur die Handyansichten einer angemeldeten und für das Projekt laufenden Erweiterung', async () => {
  const handlers = agentApiHandlers({
    ...noShow,
    services: noServices,
    autopilots: noProposals,
    catalog: noCatalog,
    views: fakeViewWindows().views,
    capture: fakeWindowCapture().capture,
    ecsModel: noEcsModel,
    core: windowlessCore(),
    chats: noChats,
    words: () => ({ page: de.sidebar.pageContext, status: de.status })
  })
  const contributed = createContributedOperations()
  const gate = createAgentApiGate({
    devices: { recognize: (id) => ({ id, control: false, start: false }), onChange: () => () => {} },
    operations: KERNEL_OPERATIONS,
    handlers,
    contributed,
    access: { check: vi.fn() }
  })
  const project = crypto.randomUUID()
  const id = crypto.randomUUID()
  const list = vi.fn(async () => ({ rows: [], branches: [], projects: [{ name: 'Repo' }] }))
  const inspect = vi.fn(async () => ({ sessions: { sessions: ['eine'], startIn: project } }))
  const phone = gate.forDevice('A', {
    session: () => undefined,
    project: (key) => (key === project ? U : undefined),
    hasWindow: () => true,
    pulls: {
      ...{ list, inspect, recordOf: async () => undefined, renew: () => {} },
      ...{ arrange: async () => ({ reason: 'gone' }), rank: async () => ({ reason: 'gone' }) }
    }
  })
  const read = () => phone.call('pull-requests.list', { project })
  let enabled = false
  const make = vi.fn(() => {
    throw Error('Die Fensteransicht gehört nicht aufs Handy.')
  })
  const register = (extension: string) =>
    contributed.add(
      lazyOperations({
        extension: { id: extension, calls: [] },
        operations: contributed.operations.filter(({ id }) => id.startsWith('pull-requests.')),
        make,
        activate: () => ({}),
        on: { enabled: (_, root) => root === U && enabled },
        core: () => undefined
      })
    )
  const real = register('pull-requests')
  expect(await read()).toEqual({ reason: 'no-access' })
  enabled = true
  expect(await read()).toEqual({ ok: true, value: { rows: [], branches: [], projects: [{ name: 'Repo' }] } })
  expect(await phone.call('pull-requests.inspect', { project, id })).toEqual({
    ok: true,
    value: { sessions: { sessions: ['eine'] } }
  })
  expect(inspect).toHaveBeenCalledWith(project, id, expect.any(AbortSignal), undefined)
  real.dispose()
  expect(await read()).toEqual({ reason: 'no-access' })
  register('fremd')
  expect(await read()).toEqual({ reason: 'no-access' })
  expect(list).toHaveBeenCalledExactlyOnceWith(project, { project })
  expect(make).not.toHaveBeenCalled()
})

it('lässt die erste Aufnahme einer Erweiterung auch oberhalb der Grenze für Geräte durch', async () => {
  const watch = { ...follow, snapshot: v.string() }
  const contributed = createContributedOperations([])
  contributed.add({ extension: { id: 'demo', calls: [watch.id] }, handlers: {} })
  const value = 'a'.repeat(MCP_REPLY_MAX_BYTES + 1)
  const gate = createAgentApiGate({
    operations: [watch] as const,
    contributed,
    handlers: {
      'demo.follow': {
        scope: callerScope,
        async open() {
          return { snapshot: async () => ({ seq: 1, value }), subscribe: () => ({ dispose() {} }) }
        }
      }
    },
    isOpen: () => true,
    access: { check: vi.fn(), peek: vi.fn(), onChange: () => ({ dispose() {} }) }
  })
  const stop = new AbortController()
  try {
    const stream = await gate.forExtension('demo').subscribe(watch.id, {}, { environment: U, signal: stop.signal })
    if ('reason' in stream) throw Error(stream.reason)
    expect((await stream[Symbol.asyncIterator]().next()).value).toHaveProperty('snapshot', value)
  } finally {
    stop.abort()
  }
})
