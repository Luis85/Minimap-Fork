/**
 * Die Agenten-API im Zusammenbau (agenten-zugriff/08): Client-Tokens mit Namen im Fenster des Zugriffs, unter
 * „Vorab erteilt“ je Umgebung, und ein Widerruf, der Freigaben beendet und die Vorab-Freigabe aus der Einstellung nimmt.
 */
import { describe, expect, it, vi } from 'vitest'
import { composeAgentApiWiring } from '@src/main/app/agent-api-wiring'
import { absolutePath } from '@src/shared/brands'
import { settingDefaults, type SettingKey, type SettingValues } from '@src/shared/settings'
import { memoryClientTokenFile } from '@tests/fakes/client-tokens'
import { recordingEvents } from '@tests/fakes/event-sink'
import { memoryFiles } from '@tests/fakes/memory-files'
import { noViews } from '@tests/fakes/views'

const U = absolutePath('/u')
const V = absolutePath('/v')

async function setup() {
  const values: SettingValues = { ...settingDefaults() }
  const listeners: ((key: SettingKey) => void)[] = []
  const settings = {
    get: <K extends SettingKey>(key: K) => values[key],
    set: <K extends SettingKey>(key: K, value: SettingValues[K]) => {
      values[key] = value
      for (const listener of listeners) listener(key)
    },
    onSet: (listener: (key: SettingKey) => void) => {
      listeners.push(listener)
      return () => undefined
    }
  }
  const api = composeAgentApiWiring(
    {
      events: recordingEvents(),
      settings,
      files: memoryFiles({}),
      registry: { pages: () => [], environmentOf: () => null },
      own: (resource) => resource,
      platform: 'linux'
    },
    {
      endpoint: { mount: () => ({ dispose: () => {} }) },
      sessionTokens: { recognize: () => undefined },
      clientTokenFile: memoryClientTokenFile(),
      views: noViews,
      log: { error: vi.fn() }
    }
  )
  await vi.waitFor(async () => expect(await api.clientTokens.create('Codex im Terminal', U)).toHaveProperty('token'))
  const clientId = api.clientTokens.list()[0]!.clientId
  return { api, values, clientId }
}

describe('composeAgentApiWiring', () => {
  it('ein Client heißt wie sein Client-Token und steht unter „Vorab erteilt“ seiner Umgebung', async () => {
    const { api, clientId } = await setup()
    await expect(api.agentAccess.window.preGrants(U)).resolves.toContainEqual({
      holder: { kind: 'client', clientId },
      name: 'Codex im Terminal',
      level: 'off'
    })
    await expect(api.agentAccess.window.preGrants(V)).resolves.not.toContainEqual(
      expect.objectContaining({ holder: { kind: 'client', clientId } })
    )
  })

  it('Widerruf: der Zugriff endet, die Vorab-Freigabe fällt aus der Einstellung, das Tor erkennt niemanden', async () => {
    const { api, values, clientId } = await setup()
    api.agentAccess.register.preGrant({ kind: 'client', clientId }, U, 'view')
    expect(values.agentApiAccess).toEqual({ [U]: { [`client:${clientId}`]: 'view' } })
    await api.clientTokens.revoke(clientId)
    expect(values.agentApiAccess).toEqual({})
    const codex = { kind: 'external', client: clientId, connection: 'mcp', environment: U } as const
    expect(api.access.check({ caller: codex, required: 'view', environment: U, pageIncluded: true })).toMatchObject({
      reason: 'access-revoked'
    })
    await expect(
      api.gate.answer({ operation: 'view.show', caller: { reason: 'no-caller' }, input: {} })
    ).resolves.toEqual({ reason: 'no-caller' })
  })
})
