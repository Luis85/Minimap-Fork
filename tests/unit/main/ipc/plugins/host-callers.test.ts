/**
 * Nutzer-Erweiterungen als Aufrufer am Tor (agenten-zugriff/48): Aufsicht über den Host und Anmeldung sind echt, der
 * Host-Prozess ist ein Ersatzteil. Ohne `calls` im Manifest erreicht eine Erweiterung genau die Grundfläche der API v1.
 */
import { describe, expect, it } from 'vitest'
import { callerScope, createAgentApiGate, createContributedOperations } from '@src/main/agent-api'
import { hostCallers } from '@src/main/ipc/plugins/host-callers'
import type { MainPart } from '@src/main/ipc/plugins/user-extensions'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import type { AgentOperation } from '@src/shared/agent-api/define-operation'
import { absolutePath } from '@src/shared/brands'
import { EXTENSION_API_CALLS } from '@src/shared/extension-api/base-calls'
import { readManifest } from '@src/shared/extension-api/manifest'
import { corePluginsWithContract } from '@src/shared/plugins/contracts'
import { echo, U } from '@tests/support/agent-api-example'
import { probeManifest } from '@tests/support/user-probe'
import { part, supervised } from '@tests/fakes/extension-host'

const V = absolutePath('/v')
const operations: readonly AgentOperation[] = AGENT_OPERATIONS.map((operation) => ({
  ...echo,
  id: operation.id,
  ...(operation.callers && { callers: operation.callers })
}))
const main = (key: string, calls?: string[]) => part(key, undefined, { main: 'main.js', ...(calls && { calls }) })

async function setup(parts: MainPart[], appliesIn = (_part: MainPart, _environment: string) => true) {
  const supervisor = supervised([])
  let running = parts
  supervisor.setRead(async () => running)
  const contributed = createContributedOperations([])
  const added = hostCallers({ host: supervisor.host, operations: contributed, appliesIn })
  await supervisor.host.refresh()
  const run = async () => ({ ok: true as const, value: { said: '' } })
  const gate = createAgentApiGate({
    operations,
    handlers: Object.fromEntries(operations.map(({ id }) => [id, { scope: callerScope, run }])) as never,
    access: { check: () => ({ reason: 'no-access', askable: true }) },
    contributed,
    isOpen: () => true
  })
  const ask = (id: string, operation: string, environment = U) =>
    gate.forExtension(id).call(operation, { text: '' }, { environment })
  return {
    ask,
    added,
    /** Welche Operationen des Katalogs die Erweiterung erreicht. */
    async reached(id: string) {
      const answers = await Promise.all(operations.map(async (one) => ({ id: one.id, answer: await ask(id, one.id) })))
      return answers.filter(({ answer }) => 'ok' in answer).map((one) => one.id)
    },
    async change(next: MainPart[]) {
      running = next
      await supervisor.host.refresh()
    }
  }
}

describe('Nutzer-Erweiterungen am Tor', () => {
  it('ohne `calls` genau die Grundfläche der API v1, mit `calls` dazu genau diese', async () => {
    const { reached } = await setup([main('ohne'), main('mit', ['board.move-ticket', 'access.grant'])])
    expect((await reached('ohne')).toSorted()).toEqual([...EXTENSION_API_CALLS].toSorted())
    // `access.grant` darf nur der Mensch, auch wenn das Manifest es nennt.
    expect((await reached('mit')).toSorted()).toEqual([...EXTENSION_API_CALLS, 'board.move-ticket'].toSorted())
  })

  it('aus einem Ordner nur für ihn; endet sie, erreicht sie das Tor nicht mehr', async () => {
    const { added, ask, change } = await setup([main('team.f1')], (_part, environment) => environment === U)
    expect(await ask('team', 'board.show')).toMatchObject({ ok: true })
    expect(await ask('team', 'board.show', V)).toEqual({ reason: 'extension-off' })
    await change([])
    expect(await ask('team', 'board.show')).toEqual({ reason: 'extension-off' })
    await change([main('team.f1')])
    expect(await ask('team', 'board.show')).toMatchObject({ ok: true })
    added.dispose()
    expect(await ask('team', 'board.show')).toEqual({ reason: 'extension-off' })
  })

  it('das Manifest: `calls` sind Kennungen des Katalogs, höchstens der Form nach geprüft', () => {
    const read = (calls: unknown) => readManifest(probeManifest('eins', { calls }))
    expect(read(['board.show'])).toMatchObject({ manifest: { calls: ['board.show'] } })
    expect(read(undefined)).toMatchObject({ manifest: { calls: [] } })
    for (const wrong of [['Board.show'], ['board'], ['board.*'], 'board.show'])
      expect(read(wrong)).toMatchObject({ reason: 'invalid-manifest' })
  })
})

it('was Grundfläche und Kern-Erweiterungen nennen, gibt es im Katalog', () => {
  const known = new Set<string>(AGENT_OPERATIONS.map(({ id }) => id))
  const named = [
    ...EXTENSION_API_CALLS,
    ...corePluginsWithContract.flatMap((plugin) => ('calls' in plugin ? plugin.calls : []))
  ]
  expect(named.filter((id) => !known.has(id as string))).toEqual([])
})
