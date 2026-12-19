/**
 * Ersatz für den Port `OllamaApi` ohne Netz, für Schichten über dem Adapter. Er liest dieselben Aufzeichnungen
 * wie `ollama-server.ts`, schon geprüft wie der Adapter, und besteht dieselbe Konformitätsprüfung
 * (`tests/agent-providers/ollama-conformance.ts`).
 */
import type { OllamaApi, OllamaReason, OllamaShow, OllamaTag } from '../../src/main/ports/ollama-api'
import { parseShow, parseTags } from '../../src/main/adapters/ollama/parse'
import { ollamaFixture, type OllamaServerOptions } from './ollama-server'

export interface FakeOllamaOptions extends Pick<OllamaServerOptions, 'models'> {
  /** `stopped`: Verbindung abgelehnt wie bei einem Server, der nicht läuft. */
  state?: 'running' | 'stopped'
  /** Bricht `show` mit diesem Grund ab. */
  showFails?: OllamaReason
}

const shows: Record<string, string> = {
  'qwen3:1.7b': 'show-qwen3_1.7b.json',
  'llama3.2:1b': 'show-llama3.2_1b.json',
  'gemma3:1b': 'show-gemma3_1b.json'
}

export function fakeOllamaApi(options: FakeOllamaOptions = {}): OllamaApi & { state: 'running' | 'stopped' } {
  const tags = (): OllamaTag[] => {
    const all = parseTags(JSON.parse(ollamaFixture('tags.json'))) ?? []
    if (options.models === 'none') return []
    return options.models === 'no-tools' ? all.filter((item) => item.name === 'gemma3:1b') : all
  }
  const fake = {
    state: options.state ?? 'running',
    async version() {
      return fake.state === 'running' ? { value: '0.40.24' } : ({ reason: 'server-unreachable' } as const)
    },
    async tags() {
      return fake.state === 'running' ? { value: tags() } : ({ reason: 'server-unreachable' } as const)
    },
    async show(model: string) {
      if (fake.state !== 'running') return { reason: 'server-unreachable' } as const
      if (options.showFails) return { reason: options.showFails }
      const file = shows[model]
      const value: OllamaShow | undefined = file ? parseShow(JSON.parse(ollamaFixture(file))) : undefined
      return value ? { value } : ({ reason: 'model-missing' } as const)
    }
  }
  return fake
}
