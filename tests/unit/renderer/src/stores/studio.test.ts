import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyStudio, type StudioSnapshot } from '@src/shared/studio/model'
import { useNoticesStore } from '@src/renderer/src/stores/notices'
import { useNewSessionStore } from '@src/renderer/src/stores/new-session'
import { useStudioStore } from '@src/renderer/src/stores/studio'
import { fakeApi } from '../../../api-module'
import type { FakeApi } from '../../../fake-api'

let api: FakeApi
beforeEach(() => {
  api = fakeApi()
  api.studio.create.mockResolvedValue({ ok: true })
  api.studio.assign.mockResolvedValue({ ok: true })
  setActivePinia(createPinia())
})

const clickdummy = { path: '.scratch/kunden/prototype/liste/clickdummy.html', area: 'kunden', topic: 'liste' }
const snapshot = (fields: Partial<StudioSnapshot>): StudioSnapshot => ({ ...emptyStudio(), revision: 1, ...fields })

describe('Speicher des Reiters „Studio“ (design-studio/08)', () => {
  it('folgt dem Hauptprozess und übernimmt nur einen neueren Stand', () => {
    const studio = useStudioStore()
    studio.follow()
    studio.follow()
    expect(api.studio.show).toHaveBeenCalledTimes(1)
    api.emit('studio.snapshot', snapshot({ revision: 2, unset: [clickdummy] }))
    api.emit('studio.snapshot', snapshot({ revision: 1 }))
    expect(studio.snapshot.unset).toEqual([clickdummy])
  })

  it('legt einen Clickdummy beim ersten Öffnen an, ein zweiter Klick mit derselben ID (S7)', async () => {
    const studio = useStudioStore()
    api.studio.create.mockResolvedValueOnce({ ok: true }).mockResolvedValueOnce({ reason: 'exists' })
    await studio.openUnset(clickdummy)
    await studio.openUnset(clickdummy)
    const [first, second] = api.studio.create.mock.calls.map(([input]) => input)
    expect(first).toEqual({
      id: expect.stringMatching(/^pr-[0-9a-z]{18}$/),
      name: 'liste',
      source: { kind: 'file', path: clickdummy.path }
    })
    expect(second?.id).toBe(first?.id)
    // `exists` ist kein Fehler: Die Datei gibt es, sie wird gewählt.
    expect(studio.selected).toBe(first?.id)
  })

  it('speichert eine Dev-URL nur als Loopback ohne Query; sonst bleibt der Grund', async () => {
    const studio = useStudioStore()
    studio.showDevUrl()
    expect(await studio.saveDevUrl('App', 'https://kunden.example.com/')).toBe('not-loopback')
    expect(await studio.saveDevUrl('App', 'http://localhost:5173/a?b=1')).toBe('query')
    expect(api.studio.create).not.toHaveBeenCalled()
    expect(await studio.saveDevUrl(' App ', 'http://localhost:5173/kunden')).toBeUndefined()
    expect(api.studio.create).toHaveBeenCalledWith({
      id: expect.any(String),
      name: 'App',
      source: { kind: 'url', origin: 'http://localhost:5173', route: '/kunden' }
    })
    expect(studio.dialog).toBeUndefined()
  })

  it('ordnet eine aus dem Studio gestartete Session ihrem Prototyp zu (Q8)', async () => {
    const studio = useStudioStore()
    const newSession = useNewSessionStore()
    let launched: ((id: string) => void) | undefined
    vi.spyOn(newSession, 'onSessionLaunched').mockImplementation((listener) => {
      launched = listener as (id: string) => void
      return () => undefined
    })
    studio.follow()
    studio.expectStart('pr-01m9k00000000000aa')
    launched?.('s-1')
    await flushPromises()
    expect(api.studio.assign).toHaveBeenCalledWith({ id: 'pr-01m9k00000000000aa', session: 's-1' })
    // Ein Start ohne Prototyp ordnet nichts zu.
    studio.expectStart(undefined)
    launched?.('s-2')
    expect(api.studio.assign).toHaveBeenCalledTimes(1)
  })

  it('öffnet eine HTML-Datei aus dem Explorer im Studio: der vorhandene Prototyp, sonst ein neuer', async () => {
    const studio = useStudioStore()
    studio.follow()
    api.emit('explorer.studioChosen', 'web/start.html')
    await flushPromises()
    expect(api.studio.create).toHaveBeenCalledWith({
      id: expect.any(String),
      name: 'start',
      source: { kind: 'file', path: 'web/start.html' }
    })
    api.emit(
      'studio.snapshot',
      snapshot({
        revision: 2,
        prototypes: [
          {
            kind: 'editable',
            file: 'f',
            version: 'v',
            id: 'pr-01m9k00000000000aa',
            name: 'Liste',
            createdAt: '2026-12-12T09:00:00.000Z',
            source: { kind: 'file', path: clickdummy.path },
            openNotes: 0
          }
        ]
      })
    )
    api.emit('explorer.studioChosen', clickdummy.path)
    await flushPromises()
    expect(api.studio.create).toHaveBeenCalledTimes(1)
    expect(studio.selected).toBe('pr-01m9k00000000000aa')
  })

  it('meldet einen abgewiesenen Schreibvorgang als Wort', async () => {
    const studio = useStudioStore()
    api.studio.assign.mockResolvedValueOnce({ reason: 'gone' })
    expect(await studio.assign('pr-01m9k00000000000aa', null)).toBe(false)
    expect(useNoticesStore().items.at(-1)).toMatchObject({
      tone: 'error',
      text: 'Studio',
      detail: 'Inzwischen gelöscht'
    })
  })
})
