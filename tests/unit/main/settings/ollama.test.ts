import { expect, it, vi } from 'vitest'
import { createSettings, ollamaSettings } from '@src/main/settings'
import { fakeAppData } from '@tests/fakes/app-data'

function settings(stored: Record<string, unknown>) {
  const appData = fakeAppData({ read: () => stored })
  return createSettings({ appData, broadcast: vi.fn(), log: { info: vi.fn(), error: vi.fn() } })
}

it('liest Port und Kontext je Modell bei jedem Aufruf neu (ollama-integration/09)', () => {
  const store = settings({ ollamaPort: 11500, ollamaContexts: { 'qwen3:1.7b': 16384 } })
  const ollama = ollamaSettings(() => store)
  expect(ollama.port()).toBe(11500)
  expect(ollama.contextLength('qwen3:1.7b')).toBe(16384)
  expect(ollama.contextLength('llama3.2:1b')).toBe(8192)
  store.set('ollamaPort', 11600)
  store.set('ollamaContexts', { 'llama3.2:1b': 4096 })
  expect(ollama.port()).toBe(11600)
  expect(ollama.contextLength('llama3.2:1b')).toBe(4096)
})

it('ein gespeicherter Port außerhalb der Grenzen gilt als 11434', () => {
  expect(ollamaSettings(() => settings({ ollamaPort: 0 })).port()).toBe(11434)
})
