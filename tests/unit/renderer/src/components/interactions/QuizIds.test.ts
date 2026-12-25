// Ticket 82: Ein gespeichertes Quiz darf Aufgaben, Vorgaben und Lücken haben, die wie ein Glied jedes Objekts heißen.
// Jede Antwort dazu und zu ihrer Nachbarin steht im Feld, geht an den Hauptprozess und zählt; `hasOwnProperty` ist
// dabei der Sonderfall, den Vues tiefer Proxy immer mit seiner eigenen Funktion beantwortet. Der Fake-Hauptprozess
// wendet die Aktionen mit denselben reinen Schritten an wie der echte.
import { flushPromises } from '@vue/test-utils'
import * as v from 'valibot'
import { defineComponent, h } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import QuickBlock from '@src/renderer/src/components/interactions/QuickBlock.vue'
import { useInteractionsStore } from '@src/renderer/src/stores/interactions'
import { interactions } from '@src/shared/contract/interactions'
import type { FrameItem } from '@src/shared/interactions/frame'
import { localIdSchema } from '@src/shared/interactions/ids'
import { quizContentSchema, quizModelOf } from '@src/shared/interactions/quick/quiz-content'
import { quickFrameOf } from '@src/shared/interactions/quick/read'
import { applyQuizAction, type QuizAction, type QuizRunState } from '@src/shared/interactions/quiz-run'
import { quizRunView } from '@src/shared/interactions/quiz-run-view'
import { sid } from '@tests/fakes/session-id'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'

type Json = Record<string, unknown>

const INHERITED = [...Object.getOwnPropertyNames(Object.prototype), 'prototype', 'constructor']
/** Namen mit `_` am Anfang waren nie eine Kennung; alle anderen kann ein gespeichertes Quiz tragen. */
const NAMES = [...new Set(INHERITED)].filter((name) => v.is(localIdSchema, name))

const settle = () => flushPromises()

/** Ein gespeichertes Quiz im Rahmen; `sent` sind die Aktionen an den Hauptprozess, `failed` jeder Fehler der App. */
async function mountStored(...items: Json[]) {
  const content = v.parse(quizContentSchema, { type: 'quiz', title: 'JavaScript', items })
  const model = quizModelOf(content)!
  const frame = quickFrameOf(content)!
  let state: QuizRunState = {}
  const itemOf = (): FrameItem => ({
    interactionId: 'i82',
    version: 1,
    sessionId: sid('s1'),
    state: 'published',
    block: 'quiz',
    purpose: 'quiz',
    question: frame.question,
    quiz: frame.quiz!,
    quizRun: quizRunView(content, model, state)
  })
  const sent: QuizAction[] = []
  const api = createFakeApi()
  api.preview.documentImage.mockResolvedValue({ reason: 'missing' } as never)
  api.answer(interactions.quiz, async (input) => {
    const { action } = v.parse(interactions.quiz.input, structuredClone(input))
    sent.push(action)
    const next = applyQuizAction(model, state, action)
    if ('reason' in next) return next
    state = next.run
    return itemOf()
  })
  const Host = defineComponent(() => {
    const store = useInteractionsStore()
    return () => (store.items[0] ? h(QuickBlock, { item: store.items[0], block: 'quiz' }) : null)
  })
  const { wrapper } = mountWithApp(Host, { api, attach: true })
  const failed = vi.fn()
  wrapper.vm.$.appContext.config.errorHandler = failed
  useInteractionsStore().items = [itemOf()]
  await settle()
  const click = async (selector: string) => {
    await wrapper.get(selector).trigger('click')
    await settle()
  }
  await wrapper.get('input[value="test"]').setValue(true)
  await click('[data-test="quiz-start-button"]')
  const answered = () => sent.flatMap((action) => (action.type === 'answer' ? [action.value] : [])).at(-1)
  return { wrapper, click, answered, failed }
}

type Mounted = Awaited<ReturnType<typeof mountStored>>

/** Setzt ein Feld der Aufgabe wie der Nutzer. */
async function fill({ wrapper }: Mounted, selector: string, value: string | boolean) {
  await wrapper.get(`[data-test="quiz-task"] ${selector}`).setValue(value)
  await settle()
}

/** Was die Felder der gezeigten Aufgabe zeigen: Texte, Auswahlen, Häkchen und Reihenfolge. */
const shown = ({ wrapper }: Mounted) => [
  ...wrapper.findAll<HTMLInputElement>('[data-test="quiz-task"] :is(input, select, textarea)').map(({ element }) => {
    return element.type === 'radio' || element.type === 'checkbox' ? element.checked : element.value
  }),
  ...wrapper.findAll('[data-entry]').map((row) => row.attributes('data-entry'))
]

const options = [
  { id: 'x', label: 'X' },
  { id: 'y', label: 'Y' }
]
const region = { y: 0, width: 100, height: 100 }

interface Case {
  item: Json
  /** Beantwortet die Aufgabe richtig. */
  solve: (mounted: Mounted) => Promise<void>
  right: unknown
}

const gapsCase = (taskId: string, gap: string): Case => ({
  item: {
    id: taskId,
    kind: 'cloze',
    question: 'Ergänze',
    text: `[[${gap}]] und [[b]]`,
    gaps: [
      { id: gap, accepted: ['x'] },
      { id: 'b', accepted: ['y'] }
    ]
  },
  // Erst die Nachbarin, dann die Lücke, dann beide noch einmal: Jede Eingabe schreibt über alle Entwürfe.
  solve: async (mounted) => {
    await fill(mounted, '[data-gap="b"]', 'falsch')
    await fill(mounted, `[data-gap="${gap}"]`, 'x')
    await fill(mounted, '[data-gap="b"]', 'y')
    expect(shown(mounted), gap).toEqual(['x', 'y'])
  },
  right: { [gap]: 'x', b: 'y' }
})

const promptsCase = (taskId: string, prompt: string): Case => ({
  item: {
    id: taskId,
    kind: 'matching',
    question: 'Zuordnen',
    prompts: [
      { id: prompt, label: 'Eins', match: 'x' },
      { id: 'b', label: 'Zwei', match: 'y' }
    ],
    options
  },
  solve: async (mounted) => {
    await fill(mounted, '[data-prompt="b"] select', 'x')
    await fill(mounted, `[data-prompt="${prompt}"] select`, 'x')
    await fill(mounted, '[data-prompt="b"] select', 'y')
    expect(shown(mounted), prompt).toEqual(['x', 'y'])
  },
  right: { [prompt]: 'x', b: 'y' }
})

const filled = (item: Json, selector: string, value: string | boolean, right: unknown): Case => ({
  item: { question: 'Was?', ...item },
  solve: (mounted) => fill(mounted, selector, value),
  right
})

/** Jede Stelle, deren Kennung Schlüssel einer Antwort wird: Aufgaben aller Arten, Vorgaben und Lücken. */
const PLACES: Readonly<Record<string, (id: string) => Case>> = {
  Lücke: (id) => gapsCase('a', id),
  Vorgabe: (id) => promptsCase('a', id),
  'Aufgabe cloze': (id) => gapsCase(id, 'g'),
  'Aufgabe matching': (id) => promptsCase(id, 'p'),
  'Aufgabe single': (id) => filled({ id, options, correct: ['x'] }, 'input[value="x"]', true, 'x'),
  'Aufgabe multiple': (id) =>
    filled({ id, kind: 'multiple', options, correct: ['x'] }, 'input[value="x"]', true, ['x']),
  'Aufgabe true_false': (id) => filled({ id, correct: true }, 'input[value="true"]', true, true),
  'Aufgabe short_text': (id) => filled({ id, kind: 'short_text', accepted: ['MCP'] }, 'input', 'MCP', 'MCP'),
  'Aufgabe number': (id) => filled({ id, kind: 'number', value: '2', units: ['s'] }, 'input', '2 s', '2 s'),
  'Aufgabe ordering': (id) => ({
    item: { id, kind: 'ordering', question: 'Ordne', options, correct: ['y', 'x'] },
    solve: async ({ click }) => click('[data-entry="x"] [data-move="down"]'),
    right: ['y', 'x']
  }),
  'Aufgabe hotspot': (id) =>
    filled(
      {
        id,
        kind: 'hotspot',
        image: { path: 'bild.svg', alt: 'Bild' },
        regions: [
          { id: 'r1', label: 'Links', x: 0, ...region },
          { id: 'r2', label: 'Rechts', x: 500, ...region }
        ],
        correct: ['r1']
      },
      'input[value="r1"]',
      true,
      ['r1']
    )
}

const NEXT = '[data-test="quiz-main"]'
const BACK = '.quiz-task .actions .button.quiet'

describe('Gespeichertes Quiz mit Kennungen wie hasOwnProperty im Rahmen (82)', () => {
  it('prüft jeden Namen, der eine Kennung sein kann', () => {
    expect(NAMES).toEqual(expect.arrayContaining(['hasOwnProperty', 'constructor', 'prototype', 'toString', 'valueOf']))
    expect(INHERITED.filter((name) => !NAMES.includes(name)).every((name) => name.startsWith('_'))).toBe(true)
  })

  it.each(Object.entries(PLACES))('%s: zeigt, sendet und wertet jede Antwort', async (_place, make) => {
    for (const id of [...NAMES, 'gewoehnlich']) {
      const { item, solve, right } = make(id)
      const mounted = await mountStored(item, { id: 'zweite', question: 'Wahr?', correct: true })
      const { wrapper, click, answered, failed } = mounted
      await solve(mounted)
      expect(answered(), id).toEqual(right)

      // Weiter und zurück: Der Entwurf kommt aus dem Lauf wieder ins Feld.
      const before = shown(mounted)
      await click(NEXT)
      await fill(mounted, 'input[value="true"]', true)
      await click(BACK)
      expect(shown(mounted), id).toEqual(before)
      await click(NEXT)
      await click(NEXT)

      const row = wrapper.get(`[data-test="quiz-review"] li[data-task="${item['id'] as string}"]`)
      expect(row.text(), id).not.toContain('function')
      expect(wrapper.find('[data-test="quiz-missing"]').exists(), id).toBe(false)
      await click('[data-test="quiz-submit"]')
      expect(
        wrapper.findAll('[data-test="quiz-status"]').map((status) => status.text()),
        id
      ).toEqual(['Richtig', 'Richtig'])
      expect(failed, id).not.toHaveBeenCalled()
      wrapper.unmount()
    }
  })
})
