/** Testinstanz für die Verweisgrenze. Ein Neustart verwendet dieselben Gesprächsdaten und zählt die Anbieterstarts weiter. */
import { vi } from 'vitest'
import { routeNative } from '@src/main/ipc/routes/native'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { WorkContexts } from '@src/main/work-contexts'
import type { NativeStart } from '@src/shared/sessions/native-provider'
import { memoryFiles } from '@tests/fakes/memory-files'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import type { nativeAppData } from '@tests/fakes/native-app-data'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { memoryHistory } from '@tests/fakes/native-history'
import { testNativeSessions } from '@tests/fakes/native-registry'
import { routeHarness } from '@tests/support/route-harness'
import { env, valueOf } from '../../work-contexts/mcp-seed'
import { page } from './native-harness'

export const referenceGreeting = 'Begrüße mich'
export const referenceFiles = Array.from({ length: 49 }, (_, i) => `notiz-${i}.md`)

export async function referenceApp(
  data: ReturnType<typeof nativeAppData>,
  contexts: WorkContexts,
  starts: NativeStart[]
) {
  const provider = fakeNativeProvider('complete', 'codex', ({ prompt }, finish) =>
    finish(prompt === referenceGreeting ? 'Hallo' : 'Geprüft')
  )
  const forward = provider.start.bind(provider)
  vi.spyOn(provider, 'start').mockImplementation((input) => {
    starts.push(structuredClone(input))
    return forward(input)
  })
  const capabilities = valueOf(await provider.capabilities())
  vi.spyOn(provider, 'capabilities').mockResolvedValue({
    value: {
      ...capabilities,
      features: { ...capabilities.features, references: 'confirmed', attachments: 'confirmed' }
    }
  })
  const history = memoryHistory(data)
  const workspace = memoryFiles(Object.fromEntries(referenceFiles.map((name) => [name, 'Text ' + name])))
  const sessions = testNativeSessions(history, provider, fakeNativeFolders(), workspace)
  const registry = { environmentOf: () => ({ name: 'Projekt', path: env }) }
  const scopes = createConnectionScopes(vi.fn())
  const { call, send } = routeHarness((router) =>
    routeNative(
      router,
      sessions,
      registry,
      scopes.scopeOf,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      contexts.gate,
      contexts.sourceGate
    )
  )
  return { call, send, window: page(1), history, sessions }
}
