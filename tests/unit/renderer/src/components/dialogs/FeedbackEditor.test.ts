/** Eingaben und Fokus für den Feedback-Entwurf im Fenster (release/08). */
import { flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { expect, it } from 'vitest'
import FeedbackEditor from '@src/renderer/src/components/dialogs/FeedbackEditor.vue'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import { useFeedbackStore } from '@src/renderer/src/stores/feedback'
import { contract } from '@src/shared/contract'
import { FEEDBACK_LIMITS } from '@src/shared/feedback'
import { feedbackExamples } from '@tests/support/feedback-examples'
import { mountWithApp } from '@tests/unit/mount'

function mountEditor() {
  const { wrapper, api, pinia } = mountWithApp(FeedbackEditor, { props: { system: 'Linux' }, attach: true })
  const store = useFeedbackStore(pinia)
  api.answer(contract.feedback.open, () => ({ value: { registration: 1, version: '1.2.3', drafts: [] } }))
  api.answer(contract.feedback.save, ({ sequence, edit }) => ({
    value: {
      id: feedbackExamples['feedback.preview'].id,
      revision: sequence,
      updatedAt: sequence,
      status: { kind: 'draft' },
      fields: edit.fields
    }
  }))

  return {
    wrapper,
    api,
    store,
    counterFor: (field: HTMLInputElement | HTMLTextAreaElement) =>
      wrapper.get(`[id="${field.getAttribute('aria-describedby')}"]`),
    title: wrapper.get<HTMLInputElement>('input[type="text"]'),
    description: wrapper.get<HTMLTextAreaElement>('textarea[required]'),
    steps: () => wrapper.get<HTMLTextAreaElement>('textarea:not([required])')
  }
}

it('beschriftet die Eingaben in beiden Sprachen in ihrer natürlichen Reihenfolge', async () => {
  const { wrapper, store, counterFor, title, description, steps } = mountEditor()
  await store.open()
  const labels = () => wrapper.findAll('label').map((label) => label.text())
  const fields = [title.element, description.element, steps().element]

  expect(labels()).toEqual([
    'Problem',
    'Idee',
    'Titel',
    'Beschreibung',
    'Schritte zum Nachstellen freiwillig',
    'Version hinzufügen',
    'Betriebssystem hinzufügen'
  ])
  expect(title.element.required).toBe(true)
  expect(description.element.required).toBe(true)
  expect(steps().element.required).toBe(false)
  expect(fields.map((field) => field.labels?.[0]?.getAttribute('for'))).toEqual(fields.map((field) => field.id))
  expect(fields.map((field) => counterFor(field).text())).toEqual(['0 / 256', '0 / 65.536', '0 / 65.536'])
  expect(fields.every((field) => counterFor(field).isVisible())).toBe(true)

  setLanguage('en')
  await nextTick()
  expect(labels()).toEqual([
    'Problem',
    'Idea',
    'Title',
    'Description',
    'Steps to reproduce optional',
    'Include version',
    'Include operating system'
  ])
  expect(fields.map((field) => counterFor(field).text())).toEqual(['0 / 256', '0 / 65,536', '0 / 65,536'])
  expect(wrapper.find('[aria-live], [role="status"], [role="alert"]').exists()).toBe(false)
})

it('erhält Titel, Beschreibung und Schritte beim Wechsel zwischen Problem und Idee', async () => {
  const { wrapper, store, title, description, steps } = mountEditor()
  await store.open()
  const problem = wrapper.get<HTMLInputElement>('input[value="problem"]')
  const idea = wrapper.get<HTMLInputElement>('input[value="idea"]')
  expect(problem.element.checked).toBe(true)
  expect(idea.element.checked).toBe(false)

  await title.setValue('Leere Liste')
  await description.setValue('Die Liste bleibt leer.')
  await steps().setValue('Öffnen\nAktualisieren')
  await idea.setValue(true)
  expect(store.fields).toMatchObject({
    kind: 'idea',
    title: 'Leere Liste',
    description: 'Die Liste bleibt leer.',
    steps: 'Öffnen\nAktualisieren'
  })
  expect(idea.element.checked).toBe(true)
  expect(wrapper.findAll('textarea')).toHaveLength(1)

  await problem.setValue(true)
  expect(store.fields.kind).toBe('problem')
  expect(title.element.value).toBe('Leere Liste')
  expect(description.element.value).toBe('Die Liste bleibt leer.')
  expect(steps().element.value).toBe('Öffnen\nAktualisieren')
  await flushPromises()
})

it('sperrt den Wechsel zur Idee bis die Schritte wieder in die Längengrenze passen', async () => {
  const { wrapper, store, api, counterFor, title, description, steps } = mountEditor()
  await store.open()
  const problem = wrapper.get<HTMLInputElement>('input[value="problem"]')
  const idea = wrapper.get<HTMLInputElement>('input[value="idea"]')
  const hint = () =>
    wrapper.findAll('[id]').find((node) => node.attributes('id') === idea.attributes('aria-describedby'))
  const germanHint = 'Kürze die Schritte zum Nachstellen, bevor du zu „Idee“ wechselst.'
  const englishHint = 'Shorten the steps to reproduce before switching to “Idea”.'
  const atLimit = 'a'.repeat(FEEDBACK_LIMITS.body - 2) + '🧪'
  const oversized = atLimit + '!'

  await steps().setValue(oversized)
  expect(store.reason).toBe('over-limit')
  idea.element.click()
  await nextTick()

  expect(store.fields.kind).toBe('problem')
  expect(problem.element.checked).toBe(true)
  expect(idea.element.checked).toBe(false)
  expect(idea.element.disabled).toBe(true)
  expect(wrapper.findAll('[disabled]').map((node) => node.element)).toEqual([idea.element])
  expect(steps().isVisible()).toBe(true)
  expect(steps().element.value).toBe(oversized)
  expect(store.fields.steps).toBe(oversized)
  expect(store.text.body).toContain(oversized)
  expect(counterFor(steps().element).text()).toBe('65.537 / 65.536')
  expect(hint()?.isVisible()).toBe(true)
  expect(hint()?.text()).toBe(germanHint)

  setLanguage('en')
  await nextTick()
  expect(hint()?.isVisible()).toBe(true)
  expect(hint()?.text()).toBe(englishHint)

  await title.setValue('Leere Liste')
  await description.setValue('Die Liste bleibt leer.')
  expect(store.fields).toMatchObject({ title: 'Leere Liste', description: 'Die Liste bleibt leer.' })
  api.answer(contract.clipboard.writeText, () => ({ ok: true }))
  expect(await store.copy()).toBe(true)
  expect(api.clipboard.writeText).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(oversized))

  await steps().setValue(atLimit)
  expect(counterFor(steps().element).text()).toBe('65,536 / 65,536')
  expect(idea.element.disabled).toBe(false)
  expect(hint()).toBeUndefined()
  expect(wrapper.text()).not.toContain(englishHint)
  idea.element.click()
  await flushPromises()

  expect(idea.element.checked).toBe(true)
  expect(store.fields.kind).toBe('idea')
  expect(wrapper.find('textarea:not([required])').exists()).toBe(false)
  expect(store.draft?.fields).toMatchObject({ kind: 'idea', steps: atLimit })
  expect(store.text.body).not.toContain(atLimit)
})

it('zählt Titel und Beschreibung bis über ihre Feldgrenzen, ohne die Eingabe zu kürzen', async () => {
  const { store, counterFor, title, description } = mountEditor()
  await store.open()
  const atTitleLimit = 't'.repeat(FEEDBACK_LIMITS.title - 2) + '🧪'
  const atDescriptionLimit = 'd'.repeat(FEEDBACK_LIMITS.body)
  await title.setValue(atTitleLimit)
  await description.setValue(atDescriptionLimit)
  expect(counterFor(title.element).text()).toBe('256 / 256')
  expect(counterFor(description.element).text()).toBe('65.536 / 65.536')

  await title.setValue(atTitleLimit + '!')
  await description.setValue(atDescriptionLimit + '!')
  expect(counterFor(title.element).text()).toBe('257 / 256')
  expect(counterFor(description.element).text()).toBe('65.537 / 65.536')
  expect(title.element.value).toBe(atTitleLimit + '!')
  expect(description.element.value).toBe(atDescriptionLimit + '!')
  expect(title.element.labels?.[0]?.textContent).toBe('Titel')
  expect(description.element.labels?.[0]?.textContent).toBe('Beschreibung')
  await flushPromises()
})

it('zählt den formatierten Issue-Text mit Überschriften, Schritten und Zusätzen', async () => {
  const { wrapper, store, description, steps } = mountEditor()
  await store.open()
  const total = wrapper.get('.outgoing-length .length')
  const caption = wrapper.get('.outgoing-length .caption')
  expect(caption.text()).toBe('Gesamter Issue-Text')
  const englishCount = () => `${store.text.body.length.toLocaleString('en-US')} / 65,536`
  await steps().setValue('Öffnen\nAktualisieren')
  const atLimit = 'x'.repeat(FEEDBACK_LIMITS.body - store.text.body.length)
  await description.setValue(atLimit)
  expect(total.isVisible()).toBe(true)
  expect(total.text()).toBe('65.536 / 65.536')
  expect(total.classes('over-limit')).toBe(false)

  await description.setValue(atLimit + '!')
  expect(total.text()).toBe('65.537 / 65.536')
  expect(total.classes('over-limit')).toBe(true)
  setLanguage('en')
  await nextTick()
  expect(caption.text()).toBe('Full issue text')
  expect(store.text.body.length).not.toBe(FEEDBACK_LIMITS.body + 1)
  expect(total.text()).toBe(englishCount())

  await wrapper.get('input[aria-describedby$="-version"]').setValue(false)
  expect(total.text()).toBe(englishCount())
  await wrapper.get('input[aria-describedby$="-system"]').setValue(false)
  expect(total.text()).toBe(englishCount())
  await wrapper.get('input[value="idea"]').setValue(true)
  expect(total.text()).toBe(englishCount())
  await flushPromises()
})

it('zeigt Version und Betriebssystem neben ihren standardmäßig gewählten Optionen', async () => {
  const { wrapper, store, api } = mountEditor()
  await store.open()
  const version = wrapper.get<HTMLInputElement>('input[aria-describedby$="-version"]')
  const system = wrapper.get<HTMLInputElement>('input[aria-describedby$="-system"]')
  expect(version.element.labels?.[0]?.textContent?.trim()).toBe('Version hinzufügen')
  expect(system.element.labels?.[0]?.textContent?.trim()).toBe('Betriebssystem hinzufügen')
  expect(version.element.checked).toBe(true)
  expect(system.element.checked).toBe(true)
  const description = (id: string | undefined) => id && document.getElementById(id)?.textContent
  expect(description(version.attributes('aria-describedby'))).toBe('1.2.3')
  expect(description(system.attributes('aria-describedby'))).toBe('Linux')

  await version.setValue(false)
  expect(store.fields).toMatchObject({ includeVersion: false, includeSystem: true })
  expect(api.feedback.save.mock.lastCall?.[0].edit.fields).toEqual(store.fields)
  await system.setValue(false)
  expect(store.fields).toMatchObject({ includeVersion: false, includeSystem: false })
  expect(api.feedback.save).toHaveBeenCalledTimes(2)
  expect(api.feedback.save.mock.lastCall?.[0].edit.fields).toEqual(store.fields)

  await version.setValue(true)
  expect(store.fields).toMatchObject({ includeVersion: true, includeSystem: false })
  await system.setValue(true)
  expect(store.fields).toMatchObject({ includeVersion: true, includeSystem: true })
  await flushPromises()
})

it('übergibt einen eingefügten Text sofort und erhält auch einen zu langen Text vollständig', async () => {
  const { store, api, description } = mountEditor()
  await store.open()
  const sample = 'Erste Zeile: „Größe“ für @name\nZweite Zeile\n'
  const text = sample + 'x'.repeat(20_000 - sample.length)
  const input = description.element

  input.value = text
  input.dispatchEvent(new InputEvent('input', { inputType: 'insertFromPaste' }))
  expect(store.fields.description).toBe(text)
  expect(api.feedback.save).toHaveBeenCalledOnce()

  const oversized = text.padEnd(FEEDBACK_LIMITS.body + 1, 'x')
  input.value = oversized
  input.dispatchEvent(new InputEvent('input', { inputType: 'insertFromPaste' }))
  expect(store.fields.description).toBe(oversized)
  expect(store.reason).toBe('over-limit')
  await flushPromises()
  expect(input.value).toBe(oversized)
  expect(api.feedback.save).toHaveBeenCalledOnce()
})

it('speichert bei einer IME-Eingabe den bestätigten Text', async () => {
  const { store, api, title } = mountEditor()
  await store.open()
  const input = title.element

  input.dispatchEvent(new CompositionEvent('compositionstart'))
  input.value = 'に'
  input.dispatchEvent(new InputEvent('input', { isComposing: true }))
  expect(store.fields.title).toBe('')
  expect(api.feedback.save).not.toHaveBeenCalled()

  input.value = '日本語'
  input.dispatchEvent(new CompositionEvent('compositionend', { data: input.value }))
  expect(store.fields.title).toBe('日本語')
  expect(api.feedback.save).toHaveBeenCalledOnce()
  await flushPromises()
})

it('sperrt alle Eingaben bei gesperrtem Entwurf und setzt den Fokus nach dem Öffnen auf den Titel', async () => {
  const { wrapper, store, title, description, steps } = mountEditor()
  expect(wrapper.findAll('fieldset[disabled]')).toHaveLength(2)
  expect([title.element, description.element, steps().element].map((element) => element.disabled)).toEqual([
    true,
    true,
    true
  ])

  await store.open()
  expect(wrapper.findAll('[disabled]')).toHaveLength(0)
  wrapper.vm.focus()
  expect(document.activeElement).toBe(title.element)
})
