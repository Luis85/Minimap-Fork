/**
 * Fähigkeiten von Nutzer-Erweiterungen (erweiterungen/26, Kriterium 7): Der Stellvertreter steht vor dem Laden da,
 * lädt beim ersten Gebrauch einmal und prüft jede Antwort mit den Schemas der Fähigkeit.
 */
import { describe, expect, it, vi } from 'vitest'
import { defineAsyncComponent, nextTick, shallowRef } from 'vue'
import { userCapabilityStandIn, userSlotOf, type StandInReactivity } from '@src/renderer/src/extensions/user-slots'
import mitFaehigkeit from '@fixtures/erweiterungen/manifeste/gueltig/mit-faehigkeit.json'
import { probeManifest, userProbe } from '@tests/support/user-probe'

const profile = { id: 'reviewer', name: 'Reviewer', body: '' }
const flush = () => new Promise((resolve) => setTimeout(resolve))
const reactivity: StandInReactivity = { cell: () => shallowRef(), lazyComponent: defineAsyncComponent }
const using = (log = { error: vi.fn() }) => ({ log, reactivity })

describe('Stellvertreter einer Renderer-Fähigkeit (erweiterungen/26)', () => {
  it('sync: vor dem Laden unavailable und lädt einmal; danach die geprüfte Antwort des Bündels', async () => {
    const load = vi.fn(async () => ({ profiles: () => ({ value: [profile] }), defaults: () => ({ value: [] }) }))
    const standIn = userCapabilityStandIn('agent-directory', load, using())
    expect(load).not.toHaveBeenCalled()
    expect(standIn.profiles()).toEqual({ reason: 'unavailable' })
    expect(standIn.defaults()).toEqual({ reason: 'unavailable' })
    await flush()
    expect(load).toHaveBeenCalledTimes(1)
    expect(standIn.profiles()).toMatchObject({ value: [{ id: 'reviewer' }] })
  })

  it('eine Antwort, die nicht zum Schema passt, ist unavailable; lädt das Bündel nicht, bleibt es dabei', async () => {
    const log = { error: vi.fn() }
    const wrong = userCapabilityStandIn('agent-directory', async () => ({ profiles: () => [profile] }), using(log))
    wrong.profiles()
    await flush()
    expect(wrong.profiles()).toEqual({ reason: 'unavailable' })
    expect(log.error).toHaveBeenCalled()
    const missing = userCapabilityStandIn('agent-directory', async () => undefined, using(log))
    missing.profiles()
    await flush()
    expect(missing.profiles()).toEqual({ reason: 'unavailable' })
  })

  it('Komponenten: asynchron, beim ersten Zeigen geladen; ohne Komponente im Bündel zeigt sie nichts', async () => {
    const top = { name: 'Oben' }
    const load = vi.fn(async () => ({ top, below: {} }))
    const view = userCapabilityStandIn('worktree-view', load, using())
    const loader = (view.top as { __asyncLoader: () => Promise<unknown> }).__asyncLoader
    expect(load).not.toHaveBeenCalled()
    expect(await loader()).toBe(top)
    const empty = userCapabilityStandIn('worktree-view', async () => ({ top }), using())
    const nothing = await (empty.below as { __asyncLoader: () => Promise<unknown> }).__asyncLoader()
    expect(nothing).toHaveProperty('render')
    await nextTick()
  })
})

describe('userSlotOf (erweiterungen/26)', () => {
  it('je angebotener Renderer-Fähigkeit des Manifests ein Stellvertreter, ohne Beiträge; geladen wird nichts', () => {
    const load = vi.fn(async () => undefined)
    const part = userSlotOf(userProbe(mitFaehigkeit), load, using())
    expect(part.id).toBe('agenten-verzeichnis')
    expect(Object.keys(part.capabilities)).toEqual(['agent-directory'])
    expect(part.slots.statusItems).toEqual([])
    expect(load).not.toHaveBeenCalled()
    expect(Object.keys(userSlotOf(userProbe(probeManifest('leer')), load, using()).capabilities)).toEqual([])
  })
})
