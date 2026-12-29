/** Textkopie und Tastaturfokus bei verspäteten Antworten im Feedback-Dialog (release/08). */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import { useShownSurfacesStore } from '@src/renderer/src/composables/use-shown-surface'
import { contract } from '@src/shared/contract'
import { refOf } from '@src/shared/feedback'
import { feedback as de } from '@src/shared/i18n/de/feedback'
import { deferred } from '@tests/support/deferred'
import { unmountLeftovers } from '@tests/unit/mount'
import { draft, preview } from '../../stores/feedback.testutil'
import { openDialog } from './feedback-dialog.testutil'

afterEach(unmountLeftovers)

const copiedText = preview.post.title + '\n\n' + preview.post.body
const manualField = 'textarea[readonly]'

function expectSelectedText(field: HTMLTextAreaElement) {
  expect(field.value).toBe(copiedText)
  expect([field.selectionStart, field.selectionEnd]).toEqual([0, copiedText.length])
  expect(document.activeElement).toBe(field)
}

it('meldet das eingeblendete Feld zum Kopieren und entfernt es zusammen mit dem Dialog', async () => {
  const { api, wrapper, click, select, pinia } = await openDialog(draft)
  await select(draft)
  const { surfaces, privateSurfaces } = useShownSurfacesStore(pinia)
  const dialog = new Set(surfaces.keys())
  expect(privateSurfaces.size).toBe(1)
  api.answer(contract.clipboard.writeText, () => ({ ok: false }))
  await click(de.copy)
  expectSelectedText(wrapper.get<HTMLTextAreaElement>(manualField).element)
  const added = [...surfaces].filter(([key]) => !dialog.has(key))
  expect(added.map(([, surface]) => surface)).toStrictEqual([{ root: undefined }])
  wrapper.unmount()
  expect(surfaces.size).toBe(0)
})

it('lässt nach dem verspäteten ersten Kopiererfolg den neu gewählten Fokus bestehen', async () => {
  const { api, wrapper, button, click, select } = await openDialog(draft)
  const firstCopy = deferred<{ ok: boolean }>()
  const secondCopy = deferred<{ ok: boolean }>()
  await select(draft)
  api.answer(contract.clipboard.writeText, () => firstCopy.promise)
  await click(de.copy)
  api.answer(contract.clipboard.writeText, () => secondCopy.promise)
  await click(de.copy)
  expect(api.clipboard.writeText.mock.calls).toEqual([[copiedText], [copiedText]])

  secondCopy.resolve({ ok: false })
  await flushPromises()
  expectSelectedText(wrapper.get<HTMLTextAreaElement>(manualField).element)
  const close = button(de.close).element
  close.focus()
  expect(document.activeElement).toBe(close)

  firstCopy.resolve({ ok: true })
  await flushPromises()

  expect(document.activeElement).toBe(close)
  expect(wrapper.text()).toContain(de.copyFailed)
  expect(wrapper.text()).not.toContain(de.copied)
})

it.each([
  { outcome: 'Kopiererfolg', ok: true },
  { outcome: 'Kopierfehler', ok: false }
])('zeigt $outcome nach einer wortgleichen Vorschau an', async ({ ok }) => {
  const { api, wrapper, click, select } = await openDialog(draft)
  const pendingPreview = deferred<{ ok: true; value: typeof preview }>()
  const pendingCopy = deferred<{ ok: boolean }>()
  api.answer(contract.feedback.preview, () => pendingPreview.promise)
  api.answer(contract.clipboard.writeText, () => pendingCopy.promise)
  await select(draft)
  await click(de.preview)
  expect(wrapper.text()).toContain(de.previewing)
  expect(api.feedback.preview).toHaveBeenCalledExactlyOnceWith(refOf(draft))
  await click(de.copy)
  expect(api.clipboard.writeText).toHaveBeenCalledExactlyOnceWith(copiedText)

  pendingPreview.resolve({ ok: true, value: preview })
  await flushPromises()
  expect(wrapper.text()).toContain(de.publicNote)

  pendingCopy.resolve({ ok })
  await flushPromises()

  if (ok) {
    expect(wrapper.findAll('[role="status"]').map((status) => status.text())).toContain(de.copied)
  } else {
    expect(wrapper.get('[role="alert"]').text()).toBe(de.copyFailed)
    expectSelectedText(wrapper.get<HTMLTextAreaElement>(manualField).element)
  }
})

const previewReplies = [
  { outcome: 'eine späte wortgleiche Vorschau', reply: { ok: true, value: preview }, text: de.publicNote },
  { outcome: 'eine späte Ablehnung ohne Anmeldung', reply: { reason: 'signed-out' }, text: de.errors['signed-out'] }
] as const

it.each(previewReplies)('behält den Fokus im Kopierfeld, wenn $outcome eintrifft', async ({ reply, text }) => {
  const { api, wrapper, click, select } = await openDialog(draft)
  const pendingPreview = deferred<typeof reply>()
  api.answer(contract.feedback.preview, () => pendingPreview.promise)
  api.answer(contract.clipboard.writeText, () => ({ ok: false }))
  await select(draft)
  await click(de.preview)
  expect(wrapper.text()).toContain(de.previewing)
  await click(de.copy)
  expect(api.clipboard.writeText).toHaveBeenCalledExactlyOnceWith(copiedText)
  expectSelectedText(wrapper.get<HTMLTextAreaElement>(manualField).element)

  pendingPreview.resolve(reply)
  await flushPromises()

  expect(wrapper.text()).toContain(text)
  expect(wrapper.text()).toContain(de.copyFailed)
  expectSelectedText(wrapper.get<HTMLTextAreaElement>(manualField).element)
})
