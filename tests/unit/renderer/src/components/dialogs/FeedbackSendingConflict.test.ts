/** Textsicherung, Versandstand und Kopierauswahl bei Änderungen aus einem anderen Fenster (release/08). */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import { contract } from '@src/shared/contract'
import { refOf, type FeedbackDraft } from '@src/shared/feedback'
import { feedback as de } from '@src/shared/i18n/de/feedback'
import { feedback as en } from '@src/shared/i18n/en/feedback'
import { deferred } from '@tests/support/deferred'
import { unmountLeftovers } from '@tests/unit/mount'
import { draft, issue, preview, published, unclear } from '../../stores/feedback.testutil'
import { openDialog } from './feedback-dialog.testutil'

afterEach(unmountLeftovers)

const registration = 7
const read = { registration, id: draft.id }
const attempt = { registration, ...refOf(unclear) }
const headerStatus = 'header [role="status"]'
const publicPost = 'section[aria-labelledby="feedback-post-title"]'
const issueLink = `a[href="${issue.url}"]`
const manualCopy = 'textarea[readonly]'
const copiedText = `${preview.post.title}\n\n${preview.post.body}`

function changedAttempt(): FeedbackDraft {
  return {
    ...unclear,
    revision: 3,
    fields: { ...draft.fields, title: 'Aus dem zweiten Fenster', description: 'Dort bearbeiteter Text' },
    status: {
      kind: 'unclear',
      attemptedAt: 1_800_000_000_000,
      post: { ...preview.post, title: 'Aus dem zweiten Fenster', body: 'Dort bearbeiteter Text' }
    }
  }
}

it('fokussiert bei bleibender Sperre der Liste die bewahrte Eingabe', async () => {
  const { api, button, title, select } = await openDialog(draft)
  const foreign = changedAttempt()
  await select(draft)
  const action = button(de.create).element
  action.focus()
  expect(document.activeElement).toBe(action)

  const reading = deferred<Awaited<ReturnType<typeof api.feedback.read>>>()
  api.answer(contract.feedback.read, () => reading.promise)
  api.emit('feedback.sending', { registration, ...refOf(foreign), sending: true })
  await flushPromises()
  expect(action.disabled).toBe(true)
  if (document.activeElement === action) document.body.focus()
  expect(document.activeElement).toBe(document.body)

  reading.resolve({ value: foreign, sending: true })
  await flushPromises()

  expect(button(de.create).element).toBe(action)
  expect(action.disabled).toBe(true)
  expect(title().element.value).toBe(draft.fields.title)
  expect(title().element.disabled).toBe(false)
  expect(document.activeElement).toBe(title().element)
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it('sichert den alten Wortlaut als neuen Entwurf, während die fremde Fassung gesendet wird', async () => {
  const { api, wrapper, button, click, title, description, entry, select } = await openDialog(draft)
  const foreign = changedAttempt()
  const rescued = { ...draft, id: '7d9bec7c-3600-493d-97fe-517e46daeb3b' }
  await select(draft)
  api.answer(contract.feedback.read, () => ({ value: foreign, sending: true }))
  api.answer(contract.feedback.save, ({ edit }) => ({ value: { ...rescued, fields: edit.fields } }))
  api.emit('feedback.sending', { registration, ...refOf(foreign), sending: true })
  await flushPromises()

  expect(api.feedback.read).toHaveBeenNthCalledWith(2, read)
  expect(title().element.value).toBe(draft.fields.title)
  expect(description().element.value).toBe(draft.fields.description)
  expect(wrapper.find(publicPost).exists()).toBe(false)
  expect(button(de.savedDraft)).toBeUndefined()
  expect(button(de.saveAsNew).element.disabled).toBe(false)
  expect(api.feedback.save).not.toHaveBeenCalled()

  await click(de.saveAsNew)

  expect(api.feedback.save).toHaveBeenCalledExactlyOnceWith({
    registration,
    sequence: 1,
    edit: { fields: draft.fields }
  })
  expect(entry(rescued)!.attributes('aria-current')).toBe('true')
  expect(entry(foreign)!.get('small').text()).toBe(de.sending)
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it('zeigt den laufenden Versand auch bei einem Lesefehler im Kopf und in der Liste', async () => {
  const { api, wrapper, title, description, entry, select } = await openDialog(draft)
  await select(draft)
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))
  api.emit('feedback.sending', { ...attempt, sending: true })
  await flushPromises()

  expect(api.feedback.read).toHaveBeenNthCalledWith(2, read)
  expect(wrapper.get(headerStatus).text()).toBe(de.sending)
  expect(entry(draft)!.get('small').text()).toBe(de.sending)
  expect(title().element.disabled).toBe(true)
  expect(description().element.disabled).toBe(true)
  expect(wrapper.find(issueLink).exists()).toBe(false)
  expect(api.feedback.preview).not.toHaveBeenCalled()
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it.each([de.refresh, de.close])('belässt nach zwei Lesefehlern den Fokus auf „%s“', async (destination) => {
  const { api, button, select, title } = await openDialog(draft)
  await select(draft)
  const refresh = button(de.refresh).element

  async function beginRead(sending: boolean) {
    refresh.focus()
    expect(document.activeElement).toBe(refresh)
    const reading = deferred<Awaited<ReturnType<typeof api.feedback.read>>>()
    api.answer(contract.feedback.read, () => reading.promise)
    api.emit('feedback.sending', { ...attempt, sending })
    await flushPromises()
    expect(refresh.disabled).toBe(true)
    if (document.activeElement === refresh) document.body.focus()
    expect(document.activeElement).toBe(document.body)
    return reading
  }

  const start = await beginRead(true)
  start.resolve({ reason: 'feedback-storage' })
  await flushPromises()
  expect(title().element.disabled).toBe(true)
  expect(refresh.disabled).toBe(false)
  expect(document.activeElement).toBe(refresh)

  const end = await beginRead(false)
  const chosen = destination === de.close ? button(de.close).element : undefined
  chosen?.focus()
  if (chosen) expect(document.activeElement).toBe(chosen)
  end.resolve({ reason: 'feedback-storage' })
  await flushPromises()

  expect(title().element.disabled).toBe(true)
  expect(button(de.refresh).element).toBe(refresh)
  expect(refresh.disabled).toBe(false)
  expect(document.activeElement).toBe(chosen ?? refresh)
  expect(api.feedback.publish).not.toHaveBeenCalled()
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
})

function expectSelectedCopy(field: HTMLTextAreaElement, text = copiedText) {
  expect(field.value).toBe(text)
  expect([field.selectionStart, field.selectionEnd]).toEqual([0, text.length])
  expect(document.activeElement).toBe(field)
}

async function openManualCopyWhileSending() {
  const dialog = await openDialog(unclear)
  const { api, wrapper, click, select } = dialog
  const copyField = () => wrapper.get<HTMLTextAreaElement>(manualCopy).element
  api.answer(contract.feedback.read, () => ({ value: unclear, sending: true }))
  api.answer(contract.clipboard.writeText, () => ({ ok: false }))
  await select(unclear)
  expect(wrapper.get(headerStatus).text()).toBe(de.sending)
  await click(de.copy)
  expect(api.clipboard.writeText).toHaveBeenCalledExactlyOnceWith(copiedText)
  expectSelectedCopy(copyField())

  async function finish(result: FeedbackDraft) {
    api.answer(contract.feedback.read, () => ({ value: result }))
    api.emit('feedback.sending', { ...attempt, sending: false })
    await flushPromises()
    expect(api.feedback.read).toHaveBeenNthCalledWith(2, read)
    expect(wrapper.get(issueLink).text()).toBe(`${de.issue} #${issue.number}`)
  }

  return { wrapper, copyField, finish }
}

it('behält nach bestätigtem Versand bei gleichem Wortlaut Fokus und Kopierauswahl', async () => {
  const { copyField, finish } = await openManualCopyWhileSending()

  await finish(published)

  expectSelectedCopy(copyField())
})

it('entfernt die alte Kopierauswahl bei einem geänderten Wortlaut', async () => {
  const { wrapper, finish } = await openManualCopyWhileSending()
  const body = 'Geänderter Wortlaut des veröffentlichten Beitrags'

  await finish({
    ...published,
    fields: { ...published.fields, description: body },
    status: { kind: 'published', post: { ...preview.post, body }, issue }
  })

  expect(wrapper.get(publicPost).get('pre').text()).toBe(body)
  expect(wrapper.find(manualCopy).exists()).toBe(false)
  expect(document.activeElement).toBe(wrapper.get(issueLink).element)
})

it('fokussiert nach Sprachwechsel und abgelehntem Versand den Titel anstelle der alten Kopierauswahl', async () => {
  const fields = { ...draft.fields, kind: 'idea' as const }
  const post = { ...preview.post, body: `## ${de.idea}\n\n${fields.description}` }
  const sending: FeedbackDraft = {
    ...unclear,
    fields,
    status: { kind: 'unclear', post, attemptedAt: 1_800_000_000_000 }
  }
  const { api, wrapper, click, select, title } = await openDialog(sending)
  const text = `${post.title}\n\n${post.body}`
  api.answer(contract.feedback.read, () => ({ value: sending, sending: true }))
  api.answer(contract.clipboard.writeText, () => ({ ok: false }))
  await select(sending)
  expect(wrapper.get(headerStatus).text()).toBe(de.sending)
  await click(de.copy)
  const copy = () => wrapper.get<HTMLTextAreaElement>(manualCopy).element
  expectSelectedCopy(copy(), text)

  try {
    setLanguage('en')
    await flushPromises()
    expect(wrapper.get(headerStatus).text()).toBe(en.sending)
    expectSelectedCopy(copy(), text)

    const restored = { ...draft, fields, revision: sending.revision + 1 }
    api.answer(contract.feedback.read, () => ({ value: restored }))
    api.emit('feedback.sending', { ...attempt, sending: false })
    await flushPromises()

    expect(wrapper.find(manualCopy).exists()).toBe(false)
    const field = title().element
    expect(field.disabled).toBe(false)
    expect(document.activeElement).toBe(field)
  } finally {
    setLanguage('de')
  }
})

it.each([
  { outcome: 'weiter unklar', result: unclear },
  { outcome: 'veröffentlicht', result: published }
])('fordert nach dem Lesefehler zuerst zum Nachlesen auf ($outcome)', async ({ result }) => {
  const { api, wrapper, button, click, select } = await openDialog(unclear)
  api.answer(contract.feedback.read, () => ({ value: unclear, sending: true }))
  await select(unclear)
  expect(wrapper.get(headerStatus).text()).toBe(de.sending)
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))
  api.emit('feedback.sending', { ...attempt, sending: false })
  await flushPromises()

  expect(api.feedback.read).toHaveBeenNthCalledWith(2, read)
  expect(wrapper.text()).not.toContain(de.sending)
  expect(button(de.check)).toBeUndefined()
  expect(wrapper.text()).not.toContain(de.unknown)
  expect(wrapper.text()).not.toContain(de.unknownHelp)
  expect(button(de.remove)).toBeUndefined()
  const openSaved = button(de.savedDraft)
  expect(openSaved.isVisible()).toBe(true)
  expect(openSaved.element.disabled).toBe(false)
  expect(wrapper.find(issueLink).exists()).toBe(false)

  api.answer(contract.feedback.read, () => ({ value: result }))
  await click(de.savedDraft)

  expect(api.feedback.read).toHaveBeenNthCalledWith(3, read)
  expect(button(de.savedDraft)).toBeUndefined()
  if (result === unclear) {
    expect(button(de.check).element.disabled).toBe(false)
    expect(wrapper.get(publicPost).text()).toContain(de.unknown)
    expect(wrapper.get(publicPost).text()).toContain(de.unknownHelp)
    expect(wrapper.find(issueLink).exists()).toBe(false)
  } else {
    const link = wrapper.get(issueLink)
    expect(link.isVisible()).toBe(true)
    expect(link.text()).toBe(`${de.issue} #${issue.number}`)
    expect(button(de.check)).toBeUndefined()
  }
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
  expect(api.feedback.publish).not.toHaveBeenCalled()
})
