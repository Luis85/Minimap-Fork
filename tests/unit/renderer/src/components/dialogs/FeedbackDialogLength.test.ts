/** Die Längenwarnung im Feedback-Dialog bei einem Sprachwechsel rund um die Kontoabfrage (release/08). */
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
import { draft } from '../../stores/feedback.testutil'
import { openDialog } from './feedback-dialog.testutil'

afterEach(unmountLeftovers)

async function startPreviewAtLimit() {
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
  expect(feedbackText(fields, '', system, de).body).toHaveLength(limit)
  expect(feedbackText(fields, '', system, en).body.length).toBeGreaterThan(limit)

  const row = { ...draft, fields }
  const dialog = await openDialog(row)
  const { api, button, click, select, wrapper } = dialog
  const reply = deferred<{ reason: 'feedback-too-long' }>()
  api.answer(contract.feedback.preview, () => reply.promise)
  await select(row)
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
