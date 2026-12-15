import { afterEach, expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import StudioInterview from '@src/renderer/src/components/studio/StudioInterview.vue'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { useInterviewsStore } from '@src/renderer/src/stores/interviews'
import { contract } from '@src/shared/contract'
import { mountWithApp } from '@tests/unit/mount'

let dispose: (() => void) | undefined
afterEach(() => dispose?.())

async function setup() {
  const { wrapper, api } = mountWithApp(StudioInterview, { attach: true })
  dispose = () => wrapper.unmount()
  const env = useEnvironmentStore()
  env.environment = { path: '/a', name: 'A' }
  const interviews = useInterviewsStore()
  api.answer(contract.interviews.load, () => ({
    revision: 0,
    state: { interviews: [], defaultActor: 'alex', initiative: { alex: 'active', robin: 'ask', sam: 'note' } }
  }))
  let revision = 0
  api.answer(contract.interviews.save, () => ({ revision: ++revision }))
  api.answer(contract.interviews.ask, () => ({
    reply: { text: 'Hypothese', question: 'Welche Richtung?', key: 'direction', notes: [], choices: ['A', 'B'] }
  }))
  await interviews.load()
  await flushPromises()
  const input = () => wrapper.get('textarea[data-interview-input]')
  async function send(text: string) {
    await input().setValue(text)
    await input().trigger('keydown', { key: 'Enter' })
    await flushPromises()
  }
  return { wrapper, api, env, interviews, input, send }
}

it('beginnt erst beim Senden, kombiniert Richtungen und behält die Antwort lokal', async () => {
  const { wrapper, api, interviews, send } = await setup()
  await send('  ')
  expect(api.interviews.save).not.toHaveBeenCalled()
  await send('Idee')
  expect(interviews.current?.values.idea).toBe('Idee')
  expect(wrapper.text()).toContain('Welche Richtung?')
  for (const choice of wrapper.findAll('[data-interview-choice]')) await choice.trigger('click')
  expect(interviews.current?.unsent).toBe('A\nB')
  expect(interviews.current?.values.direction).toBeUndefined()
  expect(api.interviews.ask).toHaveBeenCalledTimes(1)
})
it('belässt die erste Nachricht bei Ablehnung und wiederholt nur den Aufruf', async () => {
  const { api, interviews, send } = await setup()
  api.answer(contract.interviews.ask, () => ({ reason: 'denied' }))
  await send('Eine Idee')
  expect(interviews.error).toBe('denied')
  expect(interviews.current?.pending).toBe(true)
  await interviews.ask()
  expect(interviews.current?.turns).toEqual([{ role: 'user', text: 'Eine Idee' }])
  expect(interviews.state.interviews).toHaveLength(1)
  expect(api.interviews.ask).toHaveBeenCalledTimes(2)
})
it('schreibt nur bestätigte Änderungen und lässt die Frage bis zur Antwort unverändert', async () => {
  const { wrapper, interviews, input, send } = await setup()
  await send('Idee')
  await input().setValue('Noch offen')
  await wrapper.get('[data-edit=idea]').trigger('click')
  const buffer = wrapper.get('[data-interview-editor]')
  await buffer.setValue('Geänderte Idee')
  expect(interviews.current?.values.idea).toBe('Idee')
  await wrapper.get('dialog form').trigger('submit')
  await flushPromises()
  expect(interviews.current?.values.idea).toBe('Geänderte Idee')
  expect(interviews.current?.unsent).toBe('Noch offen')
  expect(interviews.current?.question).toBe('Welche Richtung?')
  expect(wrapper.get('details').attributes('open')).toBeUndefined()
})
it('trennt eine verspätete Antwort beim Ordnerwechsel', async () => {
  const { api, env, send, interviews } = await setup()
  let finish!: () => void
  const deferred = new Promise<{ reason: 'denied' }>((resolve) => {
    finish = () => resolve({ reason: 'denied' })
  })
  api.answer(contract.interviews.ask, () => deferred)
  await send('Idee')
  expect(interviews.busy).toBeTruthy()
  env.environment = { path: '/b', name: 'B' }
  finish()
  await flushPromises()
  expect(interviews.busy).toBe('')
  expect(interviews.current).toBeUndefined()
  expect(interviews.state.interviews).toEqual([])
  expect(interviews.error).toBeUndefined()
})
it('fordert eine Einschätzung ausdrücklich an und erhält die laufende Frage', async () => {
  const { wrapper, interviews, api, send } = await setup()
  interviews.actor = 'robin'
  await send('Idee')
  api.answer(contract.interviews.ask, () => ({
    reply: {
      text: '',
      question: 'Andere Frage?',
      key: 'extra',
      choices: [],
      notes: [{ kind: 'blind', key: 'idea', question: 'Was fehlt?', text: 'Zwei gleiche Artikel', hidden: false }]
    }
  }))
  await interviews.critique()
  expect(api.interviews.ask).toHaveBeenLastCalledWith(expect.objectContaining({ critique: true }))
  expect(interviews.current?.question).toBe('Welche Richtung?')
  expect(interviews.current?.notes[0]?.text).toBe('Zwei gleiche Artikel')
  expect(wrapper.text()).not.toContain('Zwei gleiche Artikel')
})
it('öffnet das Abschnittsmenü per Tastatur und liefert die Änderung nur nach Speichern', async () => {
  const { wrapper, send, interviews, input } = await setup()
  await send('Idee')
  await wrapper.get('[data-interview-add] button').trigger('click')
  await flushPromises()
  wrapper.get<HTMLButtonElement>('[data-add-section=direction]').element.focus()
  const button = document.querySelector<HTMLButtonElement>('[data-add-section="audience"]')
  document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
  document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
  expect(document.activeElement).toBe(button)
  button?.click()
  await flushPromises()
  await wrapper.get('[data-interview-editor]').setValue('Support')
  await wrapper.get('dialog form').trigger('submit')
  await flushPromises()
  expect(wrapper.get('[data-section=audience]').text()).toBe('Support')
  await input().setValue('Bisherige Antwort')
  await wrapper.get('[data-edit=audience]').trigger('click')
  await wrapper.get('[data-interview-editor]').setValue('Produktteam')
  await wrapper.get('dialog form').trigger('submit')
  await flushPromises()
  await wrapper.get('details button').trigger('click')
  expect(interviews.current?.queued?.key).toBe('audience')
  await send('Bisherige Antwort')
  expect(interviews.current?.deep?.key).toBe('audience')
  await send('Mehr Überblick')
  expect(interviews.current?.suggestion).toEqual({ key: 'outcome', text: 'Mehr Überblick' })
  expect(interviews.current?.values.outcome).toBeUndefined()
  expect(interviews.current?.question).toBe('Welche Richtung?')
})

it('setzt den Standard mit dem Stern und wechselt den Actor ohne den Standard zu ändern', async () => {
  const { wrapper, interviews, api } = await setup()
  await wrapper.get('[data-interview-actor] button').trigger('click')
  await flushPromises()
  const favorites = wrapper.findAll('[role=menuitemcheckbox]')
  expect(favorites).toHaveLength(3)
  await favorites[1]!.trigger('click')
  await flushPromises()
  expect(interviews.actor).toBe('robin')
  expect(interviews.state.defaultActor).toBe('robin')
  expect(api.interviews.save).toHaveBeenCalledTimes(1)
  await wrapper.get('[data-interview-actor] button').trigger('click')
  await flushPromises()
  await wrapper.get('[data-actor=sam]').trigger('click')
  expect(interviews.actor).toBe('sam')
  expect(interviews.state.defaultActor).toBe('robin')
})
