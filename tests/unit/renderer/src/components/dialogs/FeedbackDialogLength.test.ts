/** Die Längenwarnung im Feedback-Dialog bei einem Sprachwechsel während Vorschau und Versand (release/08). */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import { contract } from '@src/shared/contract'
import { FEEDBACK_LIMITS, refOf, type FeedbackFields } from '@src/shared/feedback'
import { feedbackText } from '@src/shared/feedback-text'
import { feedback as de } from '@src/shared/i18n/de/feedback'
import { feedback as en } from '@src/shared/i18n/en/feedback'
import { deferred } from '@tests/support/deferred'
import { fakeApi } from '@tests/unit/api-module'
import { unmountLeftovers } from '@tests/unit/mount'
import { draft, preview } from '../../stores/feedback.testutil'
import { openDialog } from './feedback-dialog.testutil'

afterEach(unmountLeftovers)

async function openDialogAtLimit() {
  const system = fakeApi().host.id
  const fields: FeedbackFields = {
    ...draft.fields,
    kind: 'idea',
    description: '',
    includeVersion: false,
    includeSystem: true
  }
  const baseLength = feedbackText(fields, '', system, de).body.length
  const limit = FEEDBACK_LIMITS.description
  fields.description = 'x'.repeat(limit - baseLength)
  const text = feedbackText(fields, '', system, de)
  expect(text.body).toHaveLength(limit)
  expect(feedbackText(fields, '', system, en).body.length).toBeGreaterThan(limit)

  const row = { ...draft, fields }
  const dialog = await openDialog(row)
  await dialog.select(row)
  return { ...dialog, row, text }
}

async function startPreviewAtLimit() {
  const dialog = await openDialogAtLimit()
  const { api, button, click, row, wrapper } = dialog
  const reply = deferred<{ reason: 'feedback-too-long' }>()
  api.answer(contract.feedback.preview, () => reply.promise)
  expect(button(de.preview).element.disabled).toBe(false)
  await click(de.preview)
  expect(api.feedback.preview).toHaveBeenCalledExactlyOnceWith(refOf(row))
  expect(wrapper.text()).toContain(de.previewing)

  async function rejectPreview() {
    reply.resolve({ reason: 'feedback-too-long' })
    await flushPromises()
  }

  return { ...dialog, row, rejectPreview }
}

function warningCount(text: string, warning: string): number {
  return text.split(warning).length - 1
}

it('zeigt nach dem Sprachwechsel während der Kontoabfrage die Längenwarnung genau einmal', async () => {
  const { api, button, rejectPreview, wrapper } = await startPreviewAtLimit()
  setLanguage('en')
  await nextTick()
  expect(wrapper.text()).toContain(en.previewing)
  expect(warningCount(wrapper.text(), en.tooLong)).toBe(1)

  await rejectPreview()

  expect(warningCount(wrapper.text(), en.tooLong)).toBe(1)
  expect(button(en.preview).element.disabled).toBe(true)
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it('entfernt die Warnung beim Rückwechsel und gibt die Vorschau des erhaltenen Entwurfs frei', async () => {
  const { api, button, description, entry, rejectPreview, row, title, wrapper } = await startPreviewAtLimit()
  setLanguage('en')
  await nextTick()
  await rejectPreview()
  expect(wrapper.text()).toContain(en.tooLong)

  setLanguage('de')
  await nextTick()

  expect(entry(row)?.attributes('aria-current')).toBe('true')
  expect(title().element.value).toBe(row.fields.title)
  expect(description().element.value).toBe(row.fields.description)
  expect(button(de.preview).element.disabled).toBe(false)
  expect(api.feedback.publish).not.toHaveBeenCalled()
  expect(wrapper.text()).not.toContain(en.tooLong)
  expect(wrapper.text()).not.toContain(de.tooLong)
})

it('zeigt die frühere Ablehnung bis zum Sprachwechsel und folgt danach der Länge des angezeigten Textes', async () => {
  const { api, button, rejectPreview, wrapper } = await startPreviewAtLimit()
  await rejectPreview()
  expect(warningCount(wrapper.text(), de.tooLong)).toBe(1)

  setLanguage('en')
  await nextTick()
  expect.soft(warningCount(wrapper.text(), en.tooLong)).toBe(1)
  expect(wrapper.text()).not.toContain(de.tooLong)
  expect(button(en.preview).element.disabled).toBe(true)

  setLanguage('de')
  await nextTick()
  expect.soft(wrapper.text()).not.toContain(de.tooLong)
  expect(wrapper.text()).not.toContain(en.tooLong)
  expect(button(de.preview).element.disabled).toBe(false)
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

function expectLengthAlert(wrapper: Awaited<ReturnType<typeof openDialog>>['wrapper']) {
  expect(warningCount(wrapper.text(), en.tooLong)).toBe(1)
  const alerts = wrapper.findAll('[role="alert"]').filter((alert) => alert.text() === en.tooLong)
  expect(alerts.filter((alert) => alert.isVisible())).toHaveLength(1)
}

it('kündigt die späte Längenwarnung nach dem Sprachwechsel während der Vorschau als Alert an', async () => {
  const { api, button, rejectPreview, row, wrapper } = await startPreviewAtLimit()
  setLanguage('en')
  await nextTick()
  expect(wrapper.text()).toContain(en.previewing)

  await rejectPreview()

  expectLengthAlert(wrapper)
  expect(button(en.preview).element.disabled).toBe(true)

  setLanguage('de')
  await nextTick()
  expect(wrapper.text()).not.toContain(en.tooLong)
  expect(wrapper.text()).not.toContain(de.tooLong)
  expect(button(de.preview).element.disabled).toBe(false)
  expect(api.feedback.preview).toHaveBeenCalledExactlyOnceWith(refOf(row))
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it('kündigt die späte Längenwarnung nach dem Sprachwechsel während des Veröffentlichens als Alert an', async () => {
  const { api, button, click, row, text, wrapper } = await openDialogAtLimit()
  const reply = deferred<{ reason: 'feedback-too-long' }>()
  api.answer(contract.feedback.preview, () => ({
    ok: true,
    value: { ...preview, post: { ...preview.post, ...text } }
  }))
  api.answer(contract.feedback.publish, () => reply.promise)
  await click(de.preview)
  await click(de.publish)
  setLanguage('en')
  await nextTick()
  expect(wrapper.text()).toContain(en.publishing)

  reply.resolve({ reason: 'feedback-too-long' })
  await flushPromises()

  expectLengthAlert(wrapper)
  expect(button(en.preview).element.disabled).toBe(true)

  setLanguage('de')
  await nextTick()
  expect(wrapper.text()).not.toContain(en.tooLong)
  expect(wrapper.text()).not.toContain(de.tooLong)
  expect(button(de.preview).element.disabled).toBe(false)
  expect(api.feedback.preview).toHaveBeenCalledExactlyOnceWith(refOf(row))
  expect(api.feedback.publish).toHaveBeenCalledExactlyOnceWith({ ...refOf(row), token: preview.token })
})
