/** Der Sessions-Store folgt der Liste mit ihrem Zähler (technik/149). */
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { session } from '../../../builders'
import { fakeApi } from '../../../api-module'

beforeEach(() => {
  setActivePinia(createPinia())
})

describe('Zähler der Sessions-Liste (technik/149)', () => {
  it('ein Stand mit älterer revision, der nach einem neueren ankommt, ändert nichts', async () => {
    fakeApi().sessions.list.mockResolvedValue({ revision: 1, sessions: [session({ id: 'antwort' })] })
    const store = useSessionsStore()
    store.follow()
    await flushPromises()
    expect(store.sessions?.map(({ id }) => id)).toEqual(['antwort'])

    fakeApi().emit('sessions.changed', { revision: 3, sessions: [session({ id: 'neu' })] })
    fakeApi().emit('sessions.changed', { revision: 2, sessions: [session({ id: 'alt' })] })

    expect(store.sessions?.map(({ id }) => id)).toEqual(['neu'])
  })
})

// Früher Teil der E2E-Fälle in 02-umgebung-und-sessions (technik/208): Raster und „Daneben öffnen“ (EnvironmentView.vue) nehmen `inRaster`.
describe('Raster, Beendet und Archiv', () => {
  it('das Raster hat weder beendete noch archivierte Sessions, die wartende vorn; Beendet nur nicht archivierte', () => {
    const store = useSessionsStore()
    store.sessions = [
      session({ id: 'laeuft', status: 'running', location: 'background' }),
      session({ id: 'wartet', status: 'needs-you', location: 'terminal' }),
      session({ id: 'beendet', status: 'ended', location: 'nowhere', lastActivity: 1 }),
      // Beendet, aber noch angehängt: steht im Raster, nicht unter „Beendet“.
      session({ id: 'angehaengt', status: 'ended', location: 'app' }),
      session({ id: 'archiviert', status: 'ended', location: 'nowhere', archived: true })
    ]
    expect(store.inRaster?.map(({ id }) => id)).toEqual(['wartet', 'laeuft', 'angehaengt'])
    expect(store.ended?.map(({ id }) => id)).toEqual(['beendet'])
    expect(store.archived?.map(({ id }) => id)).toEqual(['archiviert'])
  })
})
