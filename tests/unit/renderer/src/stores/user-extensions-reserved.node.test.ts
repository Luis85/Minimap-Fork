/**
 * Eine Kennung, die als Nutzer-Erweiterung mit `reserved-id` ausfiel, erfüllt `uses` im Fenster nicht (Q22,
 * oberflaechen-architektur/26, RAHMEN26-1): Wer sie nutzt, steht als „braucht …“, läuft nicht und hat keine Befehle.
 */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { contract } from '@src/shared/contract'
import type { OutputOf } from '@src/shared/contract/define'
import type { ExtensionPlace } from '@src/shared/extension-api/discover'
import { useUserExtensionsStore } from '@src/renderer/src/stores/user-extensions'
import { probeManifest } from '@tests/support/user-probe'
import { fakeApi } from '../../../api-module'

const loadBundle = vi.hoisted(() => vi.fn<(url: string) => Promise<unknown>>())
vi.mock('@src/renderer/src/extensions/load-bundle', () => ({ loadBundle }))

const manifest = (id: string, uses: readonly string[] = []) =>
  probeManifest(id, {
    renderer: 'renderer.js',
    uses,
    contributes: { commands: { los: { title: 'los' } } },
    messages: { en: { los: 'Go' } }
  })
const ready = (id: string, place: ExtensionPlace, uses: readonly string[]) => ({
  id,
  place,
  state: { kind: 'ready' as const },
  manifest: manifest(id, uses)
})
const reserved = (id: string, place: ExtensionPlace) => ({
  id,
  place,
  state: { kind: 'failed' as const, reason: 'reserved-id' as const },
  manifest: manifest(id)
})

async function loaded(list: OutputOf<typeof contract.userExtensions.list>) {
  fakeApi().answer(contract.userExtensions.list, () => [...list])
  const store = useUserExtensionsStore()
  await store.load()
  return store
}

beforeEach(() => {
  setActivePinia(createPinia())
  loadBundle.mockReset()
  loadBundle.mockResolvedValue({ default: { commands: { los: vi.fn() } } })
})

describe('uses auf eine Kennung, die mit reserved-id ausfiel, im Fenster (Q22)', () => {
  it.each(['user', 'folder'] as const)('beide am Ort %s: „braucht board“, kein Befehl, kein Bündel', async (place) => {
    const store = await loaded([reserved('board', place), ready('dep', place, ['board'])])
    expect(store.entries('de').map(({ state }) => state)).toEqual([
      { kind: 'failed', reason: 'reserved-id' },
      { kind: 'needs', dependency: 'board' }
    ])
    expect([...store.running]).toEqual([])
    expect(store.actions('de')).toEqual([])
    expect(await store.run('dep', 'los')).toEqual({ reason: 'not-running' })
    expect(loadBundle).not.toHaveBeenCalled()
  })

  it('ist ihr Manifest kaputt, ebenso „braucht board“ (RAHMEN26-4)', async () => {
    const broken = {
      id: 'board',
      place: 'user' as const,
      state: { kind: 'failed' as const, reason: 'invalid-manifest' as const }
    }
    const store = await loaded([broken, ready('dep', 'user', ['board'])])
    expect(store.entries('de').map(({ state }) => state.kind)).toEqual(['failed', 'needs'])
    expect([...store.running]).toEqual([])
  })

  it('fiel sie im Ordner aus, läuft eine der Nutzerdaten weiter mit der Kern-Erweiterung', async () => {
    const store = await loaded([ready('dep', 'user', ['board']), reserved('board', 'folder')])
    expect([...store.running]).toEqual(['dep'])
    expect(await store.run('dep', 'los')).toEqual({ ran: true })
  })

  it('ein ausgefallener Rest git oder canvas hält nichts auf, was heute läuft (RAHMEN26-W1)', async () => {
    const store = await loaded([
      reserved('git', 'user'),
      reserved('canvas', 'user'),
      ready('dep', 'user', ['git', 'canvas'])
    ])
    expect([...store.running]).toEqual(['dep'])
  })

  it('heißt keine Nutzer-Erweiterung so, erfüllt die Kern-Erweiterung uses wie bisher', async () => {
    const store = await loaded([ready('dep', 'user', ['git', 'board'])])
    expect(store.entries('de').map(({ state }) => state)).toEqual([{ kind: 'on' }])
    expect([...store.running]).toEqual(['dep'])
  })
})
