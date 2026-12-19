import { describe, expect, it } from 'vitest'
import { readModels } from '@src/main/adapters/ollama/models'
import { nativeReasonOf, ollamaProvider } from '@src/main/adapters/ollama/provider'
import type { OllamaApi, OllamaReason } from '@src/main/ports/ollama-api'
import { ollamaOn } from '@src/main/adapters/ollama'
import { createProviderRegistry } from '@src/main/providers'
import { targets } from '@src/shared/provider-settings'
import { fakeOllamaApi } from '@tests/fakes/ollama-api'

const installed = async () => true

describe('Ollama als Anbieter', () => {
  it('kommt nur als Chat ins Register, ohne Terminal und ohne Startprüfung der Terminal-Anbieter (G1)', () => {
    const { instance } = ollamaOn('linux')
    expect(instance).toEqual({ instanceId: 'ollama', native: expect.objectContaining({ id: 'ollama' }) })
    const registry = createProviderRegistry()
    registry.register(instance)
    expect(registry.targets('all')).toEqual([targets.ollama])
    expect(registry.agents()).toEqual([])
  })

  it('meldet die Modelle als Chat-Fähigkeiten, bestätigt vor ollama-integration/06 aber keinen Weg', async () => {
    const { instance } = ollamaProvider({ api: fakeOllamaApi(), installed })
    expect(await instance.native?.capabilities()).toEqual({
      value: {
        version: '0.40.24',
        models: ['gemma3:1b', 'llama3.2:1b', 'qwen3:1.7b'].map((id) => ({ id, efforts: [], defaultEffort: null })),
        profiles: [],
        features: {}
      }
    })
  })

  it('nennt den Grund, wenn Ollama nicht bereit ist', async () => {
    const stopped = fakeOllamaApi({ state: 'stopped' })
    expect(await ollamaProvider({ api: stopped, installed }).instance.native?.capabilities()).toEqual({
      reason: 'offline'
    })
    const missing = ollamaProvider({ api: stopped, installed: async () => false })
    expect(await missing.instance.native?.capabilities()).toEqual({ reason: 'not-installed' })
    const gone = ollamaProvider({ api: fakeOllamaApi({ showFails: 'server-gone' }), installed })
    expect(await gone.instance.native?.capabilities()).toEqual({ reason: 'connection-lost' })
  })

  it('meldet beim An- und Abmelden nur den Zustand (G11)', async () => {
    const api = fakeOllamaApi()
    const native = ollamaProvider({ api, installed }).instance.native!
    const ready = { state: 'ready', subscription: true, accountId: 'local' }
    expect([await native.signIn(), await native.cancelSignIn(), await native.signOut()]).toEqual([ready, ready, ready])
    api.state = 'stopped'
    expect(await native.signOut()).toEqual({ state: 'unavailable', subscription: false, reason: 'offline' })
  })

  it('lehnt Öffnen, Start und Antworten bis ollama-integration/06 ab', async () => {
    const native = ollamaProvider({ api: fakeOllamaApi(), installed }).instance.native!
    const anything = {} as never
    const replies = await Promise.all([
      native.open(anything, () => undefined),
      native.resume(anything, () => undefined),
      native.start(anything),
      native.interrupt(anything),
      native.answer(anything),
      native.close(anything)
    ])
    expect(replies).toEqual(Array(6).fill({ reason: 'unsupported' }))
  })

  it('bildet jeden Grund der API auf einen Grund der Session ab', () => {
    const reasons: OllamaReason[] = ['server-unreachable', 'server-gone', 'model-missing', 'invalid-reply', 'rejected']
    expect(reasons.map(nativeReasonOf)).toEqual(['offline', 'connection-lost', 'missing', 'invalid-result', 'failed'])
  })
})

describe('Modelle', () => {
  function api(parts: Partial<OllamaApi>): OllamaApi {
    return { ...fakeOllamaApi(), ...parts }
  }

  it('lässt Modelle ohne completion weg, etwa Embedding-Modelle', async () => {
    const tags = async () => ({ value: [{ name: 'nomic-embed-text:latest', size: 1 }] })
    const show = async () => ({ value: { capabilities: [] } })
    expect(await readModels(api({ tags, show }))).toEqual({ value: [] })
  })

  it('nimmt die Fähigkeiten aus der Liste, wenn die Details nicht lesbar sind, und sonst keine', async () => {
    const tags = async () => ({
      value: [
        { name: 'a:1b', size: 1, capabilities: ['completion' as const, 'tools' as const], contextLength: 8192 },
        { name: 'b:1b', size: 2 }
      ]
    })
    const show = async () => ({ reason: 'invalid-reply' as const })
    expect(await readModels(api({ tags, show }))).toEqual({
      value: [{ name: 'a:1b', size: 1, tools: true, thinking: false, contextLength: 8192 }]
    })
  })

  it('überspringt ein inzwischen gelöschtes Modell', async () => {
    const tags = async () => ({
      value: [
        { name: 'weg:1b', size: 1 },
        { name: 'gemma3:1b', size: 2 }
      ]
    })
    const reply = await readModels(api({ tags }))
    expect(reply).toEqual({
      value: [{ name: 'gemma3:1b', size: 2, tools: false, thinking: false, contextLength: 32768 }]
    })
  })

  it('gibt die Liste auf, wenn der Server unterwegs wegbricht', async () => {
    expect(await readModels(fakeOllamaApi({ showFails: 'timeout' }))).toEqual({ reason: 'timeout' })
    expect(await readModels(fakeOllamaApi({ state: 'stopped' }))).toEqual({ reason: 'server-unreachable' })
  })
})
