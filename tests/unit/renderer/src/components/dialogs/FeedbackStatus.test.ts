/** Sichtbarer Versandstand und ruhige Speicheransagen im Feedbackdialog (release/08). */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import { contract } from '@src/shared/contract'
import type { OutputOf } from '@src/shared/contract/define'
import { feedback as de } from '@src/shared/i18n/de/feedback'
import { feedback as en } from '@src/shared/i18n/en/feedback'
import { deferred } from '@tests/support/deferred'
import { unmountLeftovers } from '@tests/unit/mount'
import { draft, preview, published } from '../../stores/feedback.testutil'
import { openDialog } from './feedback-dialog.testutil'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

const headerStatus = 'header [role="status"]'

it.each([
  ['de', de, 'Sendet …'],
  ['en', en, 'Sending…']
] as const)(
  'zeigt den laufenden Versand im Kopf und am betroffenen Eintrag in %s',
  async (language, words, sending) => {
    const other = {
      ...draft,
      id: '84afb875-96f9-4add-ac08-91eab831e4cb',
      fields: { ...draft.fields, title: 'Anderer Entwurf' }
    }
    const { wrapper, api, click, entry, select } = await openDialog(draft, other)
    setLanguage(language)
    const response = deferred<OutputOf<typeof contract.feedback.publish>>()
    api.answer(contract.feedback.preview, () => ({ ok: true, value: preview }))
    api.answer(contract.feedback.publish, () => response.promise)
    await select(draft)
    await click(words.preview)
    const rowStatus = (row: typeof draft) => entry(row)!.get('small')
    expect(wrapper.get(headerStatus).text()).toBe(words.saved)
    expect(rowStatus(draft).text()).toBe(words.draft)
    expect(rowStatus(other).text()).toBe(words.draft)

    await click(words.publish)

    try {
      expect(api.feedback.publish).toHaveBeenCalledOnce()
      expect(wrapper.get(headerStatus).isVisible()).toBe(true)
      expect(wrapper.get(headerStatus).text()).toBe(sending)
      expect(rowStatus(draft).isVisible()).toBe(true)
      expect(rowStatus(draft).text()).toBe(sending)
      expect(rowStatus(other).isVisible()).toBe(true)
      expect(rowStatus(other).text()).toBe(words.draft)
      const notice = wrapper.get('.loading-notice[role="status"]')
      expect(notice.isVisible()).toBe(true)
      expect(notice.text()).toBe(words.publishing)
    } finally {
      response.resolve({ ok: true, value: { draft: published } })
      await flushPromises()
    }

    expect(wrapper.get(headerStatus).text()).toBe(words.published)
    expect(rowStatus(draft).text()).toBe(words.published)
    expect(rowStatus(other).text()).toBe(words.draft)
    expect(wrapper.find('.loading-notice[role="status"]').exists()).toBe(false)
  }
)

it('aktualisiert den sichtbaren Speicherstand sofort und zählt die Ruhe nach weiterer Eingabe neu', async () => {
  const { api, description, select, wrapper } = await openDialog(draft)
  await select(draft)
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const firstText = 'Erste Änderung'
  const secondText = 'Weitere Änderung'
  const firstSave = deferred<OutputOf<typeof contract.feedback.save>>()
  api.answer(contract.feedback.save, ({ sequence, edit }) =>
    sequence === 1
      ? firstSave.promise
      : { value: { ...draft, revision: draft.revision + sequence, fields: edit.fields } }
  )
  const status = wrapper.get(headerStatus)

  await description().setValue(firstText)

  try {
    expect(api.feedback.save).toHaveBeenCalledTimes(1)
    expect(api.feedback.save.mock.lastCall?.[0].edit.fields.description).toBe(firstText)
    expect(status.isVisible()).toBe(true)
    expect(status.text()).toBe(de.saving)
    expect(status.attributes('aria-busy')).toBe('true')
    await vi.advanceTimersByTimeAsync(600)
    expect(status.attributes('aria-busy')).toBe('true')
  } finally {
    firstSave.resolve({
      value: { ...draft, revision: draft.revision + 1, fields: { ...draft.fields, description: firstText } }
    })
    await flushPromises()
  }

  expect(status.text()).toBe(de.saved)
  expect(status.attributes('aria-busy')).toBe('true')
  await vi.advanceTimersByTimeAsync(400)

  await description().setValue(secondText)

  expect(api.feedback.save).toHaveBeenCalledTimes(2)
  expect(api.feedback.save.mock.lastCall?.[0].edit.fields.description).toBe(secondText)
  await flushPromises()
  expect(status.text()).toBe(de.saved)
  expect(status.attributes('aria-busy')).toBe('true')

  await vi.advanceTimersByTimeAsync(599)
  expect(status.text()).toBe(de.saved)
  expect(status.attributes('aria-busy')).toBe('true')
  await vi.advanceTimersByTimeAsync(1)
  expect(status.text()).toBe(de.saved)
  expect(status.attributes('aria-busy')).toBe('false')
  expect(api.feedback.save).toHaveBeenCalledTimes(2)
})

it('zeigt den Speicherfehler sofort als sichtbaren Alarm', async () => {
  const { api, description, select, wrapper } = await openDialog(draft)
  await select(draft)
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  api.answer(contract.feedback.save, () => ({ reason: 'feedback-storage' }))

  await description().setValue('Ungesicherte Änderung')
  await flushPromises()

  expect(api.feedback.save).toHaveBeenCalledOnce()
  expect(wrapper.get(headerStatus).text()).toBe(de.notSaved)
  const alert = wrapper.get('[role="alert"]')
  expect(alert.isVisible()).toBe(true)
  expect(alert.text()).toBe(de.errors['feedback-storage'])
})

it('zeigt den Fehler für einen zu langen Titel sofort und wartet nach jeder Eingabe 600 ms mit der Speicheransage', async () => {
  const { api, select, title, wrapper } = await openDialog(draft)
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  await select(draft)
  await vi.advanceTimersByTimeAsync(600)
  const status = wrapper.get(headerStatus)
  expect(status.text()).toBe(de.saved)
  expect(status.attributes('aria-busy')).toBe('false')

  const overlongTitle = 'a'.repeat(257)
  await title().setValue(overlongTitle)

  const alert = wrapper.get('[role="alert"]')
  expect(alert.isVisible()).toBe(true)
  expect(alert.text()).toBe(de.overLimit)
  expect(status.text()).toBe(de.notSaved)
  expect(status.attributes('aria-busy')).toBe('true')
  await vi.advanceTimersByTimeAsync(400)

  await title().setValue(overlongTitle + '!')

  const updatedAlert = wrapper.get('[role="alert"]')
  expect(updatedAlert.isVisible()).toBe(true)
  expect(updatedAlert.text()).toBe(de.overLimit)
  expect(status.attributes('aria-busy')).toBe('true')
  await vi.advanceTimersByTimeAsync(599)
  expect(status.attributes('aria-busy')).toBe('true')
  await vi.advanceTimersByTimeAsync(1)
  expect(status.attributes('aria-busy')).toBe('false')
  expect(status.text()).toBe(de.notSaved)
  expect(api.feedback.save).not.toHaveBeenCalled()
})
