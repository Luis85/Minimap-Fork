// Ticket 83: Gespeicherte Fragerunden und Formulare dürfen einen Schritt oder ein Feld `prototype` haben. Ohne Eingabe
// zeigt ihr Baustein nichts Geerbtes, jede Eingabe steht wieder im Feld und geht unverändert an den Hauptprozess. Der
// Fake-Hauptprozess liest jede Eingabe durch den Vertrag und wendet sie mit denselben reinen Schritten an wie der echte.
import { flushPromises } from '@vue/test-utils'
import * as v from 'valibot'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import InteractionFrame from '@src/renderer/src/components/interactions/InteractionFrame.vue'
import { useInteractionsStore } from '@src/renderer/src/stores/interactions'
import { interactions } from '@src/shared/contract/interactions'
import type { FrameItem } from '@src/shared/interactions/frame'
import { localIdSchema } from '@src/shared/interactions/ids'
import { composeNodesSchema } from '@src/shared/interactions/quick/compose-tree'
import {
  applyGrillingOp,
  EMPTY_ROUND,
  grillingDraftSchema,
  type GrillingDraft
} from '@src/shared/interactions/quick/grilling-round'
import { grillingFrameSchema } from '@src/shared/interactions/quick/grilling-steps'
import { sid } from '@tests/fakes/session-id'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'

const INHERITED = [...Object.getOwnPropertyNames(Object.prototype), 'prototype'].filter((name) =>
  v.is(localIdSchema, name)
)
const options = [
  { id: 'a', label: 'A' },
  { id: 'b', label: 'B' }
]
const stepsOf = (id: string) => [
  { id, question: 'Erste Frage?', options },
  { id: 'danach', question: 'Zweite Frage?', options }
]
/** Die Namen, die ein gespeicherter Schritt tragen kann; die übrigen lehnt schon das Lesen seit jeher ab. */
const STEP_IDS = INHERITED.filter((id) => v.is(grillingFrameSchema, { steps: stepsOf(id) }))

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    }
  )
  vi.stubGlobal('matchMedia', () => ({ addEventListener: () => {}, removeEventListener: () => {} }))
  return () => vi.unstubAllGlobals()
})

const base: Pick<FrameItem, 'interactionId' | 'version' | 'sessionId' | 'state' | 'shownHere'> = {
  interactionId: 'i83',
  version: 1,
  sessionId: sid('s1'),
  state: 'pending',
  shownHere: true
}

/** Der Rahmen über dem Store der App; `apply` gibt den Stand nach einer lokalen Eingabe. */
async function mountStored(first: FrameItem, apply: (input: unknown, item: FrameItem) => FrameItem) {
  let item = first
  const api = createFakeApi()
  api.answer(interactions.open, () => ({ local: true }))
  api.answer(interactions.select, (input) => {
    item = apply(v.parse(interactions.select.input, structuredClone(input)), item)
    return item
  })
  api.answer(interactions.send, () => item)
  const Host = defineComponent(() => {
    const store = useInteractionsStore()
    return () => (store.items[0] ? h(InteractionFrame, { item: store.items[0] }) : null)
  })
  const { wrapper } = mountWithApp(Host, { api, attach: true })
  const failed = vi.fn()
  wrapper.vm.$.appContext.config.errorHandler = failed
  useInteractionsStore().items = [item]
  await flushPromises()
  const click = async (test: string) => {
    await wrapper.get(`[data-test="${test}"]`).trigger('click')
    await flushPromises()
  }
  const set = async (selector: string, value: string | boolean) => {
    await wrapper.get(selector).setValue(value)
    await flushPromises()
  }
  return { wrapper, api, click, set, failed }
}

describe('Gespeicherte Fragerunde im Rahmen (83)', () => {
  it('lässt als Schritt nur Namen zu, deren Antwort eine frühere Fassung verlor', () => {
    expect(STEP_IDS).toEqual(['prototype'])
  })

  it.each([...STEP_IDS, 'gewoehnlich'])('%s: zeigt, bestätigt und sendet die Antwort', async (id) => {
    const grilling = v.parse(grillingFrameSchema, { steps: stepsOf(id) })
    const item: FrameItem = { ...base, block: 'grilling', question: { id: 'answers', options: [] }, grilling }
    const { wrapper, api, click, set, failed } = await mountStored(item, (input, before) => {
      const { grilling: step } = input as { grilling: Parameters<typeof applyGrillingOp>[2] }
      const next = applyGrillingOp(grilling, before.round ?? EMPTY_ROUND, step)
      // Der Stand kommt durch den Vertrag zurück, wie aus dem echten Hauptprozess.
      const round: GrillingDraft = v.parse(grillingDraftSchema, next ?? before.round)
      return { ...before, round }
    })
    expect(wrapper.findAll('input:checked')).toHaveLength(0)
    expect(wrapper.text()).not.toContain('function')
    await set(`[data-test="grilling-step-${id}"] input[value="b"]`, true)
    expect(wrapper.get<HTMLInputElement>(`[data-test="grilling-step-${id}"] input[value="b"]`).element.checked).toBe(
      true
    )
    await click('grilling-next')
    await set('[data-test="grilling-step-danach"] input[value="a"]', true)
    await click('grilling-next')
    await click('send')
    expect(api.interactions.send.mock.lastCall?.[0]).toMatchObject({
      answers: [
        { stepId: id, optionId: 'b' },
        { stepId: 'danach', optionId: 'a' }
      ]
    })
    expect(failed).not.toHaveBeenCalled()
  })
})

/** Je Feldart die Eingabe des Nutzers in `field` und der Wert, der danach unter der Kennung steht. */
const FIELDS: readonly {
  kind: string
  rest: object
  value: unknown
  test: string
  fill: (mounted: Awaited<ReturnType<typeof mountStored>>, field: string) => Promise<unknown>
}[] = [
  {
    kind: 'choice',
    rest: { options },
    value: 'b',
    test: 'leaf-choice',
    fill: ({ set }, at) => set(`${at} input[value="b"]`, true)
  },
  {
    kind: 'single',
    rest: { options },
    value: 'b',
    test: 'leaf-single',
    fill: ({ set }, at) => set(`${at} input[value="b"]`, true)
  },
  {
    kind: 'many',
    rest: { options },
    value: ['b'],
    test: 'leaf-many',
    fill: ({ set }, at) => set(`${at} input[value="b"]`, true)
  },
  {
    kind: 'text',
    rest: {},
    value: 'Eigener Text',
    test: 'leaf-text',
    fill: ({ set }, at) => set(`${at} textarea`, 'Eigener Text')
  },
  {
    kind: 'slider',
    rest: { min: 0, max: 10 },
    value: 7,
    test: 'leaf-slider',
    fill: ({ set }, at) => set(`${at} input`, '7')
  },
  {
    kind: 'ranking',
    rest: { items: options },
    value: ['b', 'a'],
    test: 'leaf-ranking',
    fill: ({ wrapper }, at) => wrapper.get(`${at} [data-entry="b"] [data-move="up"]`).trigger('click')
  }
]

describe('Gespeichertes Formular im Rahmen (83)', () => {
  const contentOf = (id: string, kind: string, rest: object) => [{ kind, id, label: 'Feld', ...rest }]

  it('lässt als Feld nur Namen zu, deren Eingabe eine frühere Fassung verlor', () => {
    for (const { kind, rest } of FIELDS)
      expect(
        INHERITED.filter((id) => v.is(composeNodesSchema, contentOf(id, kind, rest))),
        kind
      ).toEqual(['prototype'])
  })

  it.each(FIELDS)(
    '$kind: zeigt nichts Geerbtes, behält die Eingabe und sendet sie',
    async ({ kind, rest, ...field }) => {
      for (const id of ['prototype', 'gewoehnlich']) {
        const item: FrameItem = {
          ...base,
          block: 'compose',
          question: { id: 'values', options: [] },
          compose: v.parse(composeNodesSchema, contentOf(id, kind, rest))
        }
        const mounted = await mountStored(item, (input, before) => {
          const { leafId, value } = input as { leafId: string; value: string }
          // Der Stand kommt durch den Vertrag zurück, wie aus dem echten Hauptprozess.
          return v.parse(interactions.items.output, [{ ...before, values: { ...before.values, [leafId]: value } }])[0]!
        })
        const { wrapper, api, click, failed } = mounted
        expect(wrapper.text(), id).not.toContain('function')
        expect(wrapper.findAll('input:checked')).toHaveLength(0)
        await field.fill(mounted, `[data-test="${field.test}"]`)
        await flushPromises()
        expect(useInteractionsStore().items[0]?.values, id).toEqual({ [id]: field.value })
        await click('send')
        expect(api.interactions.send.mock.lastCall?.[0], id).toMatchObject({ values: { [id]: field.value } })
        expect(failed, id).not.toHaveBeenCalled()
        wrapper.unmount()
      }
    }
  )
})
