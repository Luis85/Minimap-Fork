/**
 * Die Rückfrage vor dem Verlassen hängt nicht daran, ob `ViewHost` die Ansicht gerade zeigt (oberflaechen-architektur/22
 * und 23): Sie fragt den Renderer-Teil. Ein Entwurf geht darum auch dann nicht still verloren, wenn die Ansicht ausfiel
 * und abgebaut ist, noch lädt oder verdeckt ist.
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import type { LeaveDecision, ViewPart } from '@src/renderer/src/frame/view-contract'
import { useViewStore } from '@src/renderer/src/stores/view'
import { unmountLeftovers } from '@tests/unit/mount'
import { fakeApi } from '@tests/unit/api-module'
import { heldLoader, loaderOf, mountRegion, type HostProps } from './ViewHost.testutil'

fakeApi()
beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})
afterEach(() => {
  unmountLeftovers()
  vi.restoreAllMocks()
})

const page = (kind: string) => ({ type: 'page' as const, kind: kind as never })

/** Der Hauptbereich steht auf der Seite `canvas.page`; ihr Entwurf liegt außerhalb der Komponente, wie in einem Store. */
async function drafting(load: ViewPart['load'], host: Partial<HostProps> = {}) {
  let draft: string | undefined = 'Entwurf'
  const answers: (readonly LeaveDecision[] | 'stay')[] = ['stay', [{ finish: () => void (draft = undefined) }]]
  const leave = vi.fn(async () => answers.shift()!)
  const region = mountRegion({ page: { load, unsaved: () => draft !== undefined, leave } }, host)
  const view = useViewStore()
  await view.navigate(page('canvas.page'))
  await flushPromises()
  return { ...region, view, leave, draft: () => draft }
}
type Drafting = Awaited<ReturnType<typeof drafting>>

/** „Abbrechen“ lässt Seite und Entwurf stehen, „Verwerfen“ geht. */
async function asksOnce({ view, leave, draft }: Drafting): Promise<void> {
  expect(await view.navigate(page('archive'))).toBe(false)
  expect([view.page, draft(), leave.mock.calls.length]).toEqual(['canvas.page', 'Entwurf', 1])
  expect(await view.navigate(page('archive'))).toBe(true)
  expect([view.page, draft(), leave.mock.calls.length]).toEqual(['archive', undefined, 2])
}

describe('ViewHost: Ungespeichertes ohne gezeichnete Ansicht', () => {
  it('fiel sie beim Zeichnen aus und ist abgebaut, fragt der Rahmen trotzdem', async () => {
    const broken = ref(false)
    const Breaking = defineComponent({
      setup: () => () => {
        if (broken.value) throw new Error('kaputt')
        return h('p', { class: 'draft' })
      }
    })
    const window = await drafting(loaderOf(Breaking))
    expect(window.wrapper.find('.draft').exists()).toBe(true)
    broken.value = true
    await flushPromises()
    expect(window.events).toEqual([['failed', 'render-failed']])
    expect(window.wrapper.get('.view-shell').element.childElementCount).toBe(0)
    await asksOnce(window)
  })

  it('lädt ihr Code noch oder gar nicht, fragt er auch', async () => {
    const { load, calls } = heldLoader(defineComponent({ render: () => h('p') }))
    const window = await drafting(load)
    expect(calls()).toBe(1)
    await asksOnce(window)
    const failed = await drafting(async () => Promise.reject(new Error('weg')))
    expect(failed.events).toEqual([['failed', 'load-failed']])
    await asksOnce(failed)
  })

  it('verdeckt, noch nie geladen, fragt er auch', async () => {
    const load = vi.fn(loaderOf(defineComponent({ render: () => h('p') })))
    const window = await drafting(load, { hidden: true })
    expect(load).not.toHaveBeenCalled()
    await asksOnce(window)
  })
})
