/** Tastaturfokus beim eigenen Versand und beim Versand aus einem anderen Fenster (release/08). */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { contract } from '@src/shared/contract'
import { refOf, type FeedbackDraft } from '@src/shared/feedback'
import { feedback as de } from '@src/shared/i18n/de/feedback'
import { deferred } from '@tests/support/deferred'
import { unmountLeftovers } from '@tests/unit/mount'
import { draft, issue, preview, published, unclear } from '../../stores/feedback.testutil'
import { openDialog } from './feedback-dialog.testutil'

afterEach(unmountLeftovers)

const attempt = { registration: 7, ...refOf(unclear) }
const postNotice = '#feedback-post-info p[tabindex="-1"]'
const issueLink = `a[href="${issue.url}"]`
const question = '[role="alertdialog"]'

async function selectSendingPost() {
  const dialog = await openDialog(unclear)
  const { api, select, wrapper } = dialog
  api.answer(contract.feedback.read, () => ({ value: unclear, sending: true }))
  await select(unclear)

  const notice = wrapper.get(postNotice)
  expect(notice.text()).toBe(de.sending)
  expect(document.activeElement).toBe(notice.element)

  async function finish(result: FeedbackDraft) {
    api.feedback.read.mockClear()
    api.answer(contract.feedback.read, () => ({ value: result }))
    api.emit('feedback.sending', { ...attempt, sending: false })
    await flushPromises()
    expect(api.feedback.read).toHaveBeenCalledWith({ registration: attempt.registration, id: attempt.id })
  }

  return { ...dialog, finish }
}

it('gibt den Versandstand des anderen Fensters sofort für die Live-Region frei', async () => {
  const { wrapper } = await selectSendingPost()
  const status = wrapper.get('header [role="status"]')
  expect(status.text()).toBe(de.sending)
  expect(status.attributes('aria-busy')).toBe('false')
})

it('fokussiert nach bestätigtem Versand den Link zum Issue', async () => {
  const { wrapper, finish } = await selectSendingPost()

  await finish(published)

  const link = wrapper.get(issueLink)
  expect(link.text()).toBe(`${de.issue} #${issue.number}`)
  expect(document.activeElement).toBe(link.element)
})

it('fokussiert bei unklarem Ausgang den Hinweis und lässt die Suche zur Wahl', async () => {
  const { api, wrapper, button, finish } = await selectSendingPost()

  await finish(unclear)

  const notice = wrapper.get(postNotice)
  expect(notice.text()).toBe(de.unknown)
  expect(document.activeElement).toBe(notice.element)
  expect(button(de.check).element.disabled).toBe(false)
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
})

it.each([
  { outcome: 'fokussiert wieder den Titel', label: undefined },
  { outcome: 'belässt den Fokus auf Schließen', label: de.close }
])('$outcome, wenn der fremde Versand den Entwurf freigibt', async ({ label }) => {
  const { button, title, finish } = await selectSendingPost()
  const chosen = label ? button(label).element : undefined
  chosen?.focus()
  if (chosen) expect(document.activeElement).toBe(chosen)

  await finish({ ...draft, revision: unclear.revision + 1 })

  const field = title().element
  expect(field.disabled).toBe(false)
  expect(document.activeElement).toBe(chosen ?? field)
})

it('lässt den Fokus nach bestätigtem Versand auf dem Kopierknopf', async () => {
  const { wrapper, button, finish } = await selectSendingPost()
  const copy = button(de.copy).element
  copy.focus()
  expect(document.activeElement).toBe(copy)

  await finish(published)

  expect(wrapper.get(issueLink).isVisible()).toBe(true)
  expect(document.activeElement).toBe(copy)
})

it('schließt beim Beginn des fremden Versands die alte Löschrückfrage und setzt den Fokus zurück', async () => {
  const { api, wrapper, select, click, button } = await openDialog(draft)
  await select(draft)
  await click(de.remove)
  expect(wrapper.get(question).text()).toContain(de.confirmRemove)
  expect(document.activeElement).toBe(button(de.cancel).element)

  api.answer(contract.feedback.read, () => ({ value: unclear, sending: true }))
  api.emit('feedback.sending', { ...attempt, sending: true })
  await flushPromises()

  expect(wrapper.find(question).exists()).toBe(false)
  const notice = wrapper.get(postNotice)
  expect(notice.text()).toBe(de.sending)
  expect([notice.element, button(de.close).element]).toContain(document.activeElement)
  expect(api.feedback.remove).not.toHaveBeenCalled()
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

async function holdSendingRead({ api, wrapper }: Awaited<ReturnType<typeof openDialog>>) {
  const reading = deferred<Awaited<ReturnType<typeof api.feedback.read>>>()
  api.feedback.read.mockClear()
  api.answer(contract.feedback.read, () => reading.promise)
  api.emit('feedback.sending', { ...attempt, sending: true })
  await nextTick()

  expect(api.feedback.read).toHaveBeenCalledWith({ registration: attempt.registration, id: attempt.id })
  expect(wrapper.find(postNotice).exists()).toBe(false)

  return async function showSendingPost() {
    reading.resolve({ value: unclear, sending: true })
    await flushPromises()
    const notice = wrapper.get(postNotice)
    expect(notice.text()).toBe(de.sending)
    return notice.element
  }
}

function expectDisabledControlToLoseFocus(control: HTMLInputElement | HTMLTextAreaElement | HTMLButtonElement) {
  expect(control.disabled).toBe(true)
  // Chromium gibt den Fokus beim Sperren frei. happy-dom ignoriert blur() am gesperrten Element.
  if (document.activeElement === control) document.body.focus()
  expect(document.activeElement).toBe(document.body)
}

async function startSendingBeforeRead() {
  const dialog = await openDialog(draft)
  const { select, title } = dialog
  await select(draft)
  const field = title().element
  expect(document.activeElement).toBe(field)

  const showSendingPost = await holdSendingRead(dialog)

  expectDisabledControlToLoseFocus(field)

  return { ...dialog, showSendingPost }
}

it('fokussiert nach verzögertem Lesen die Versandmeldung und danach den Issue-Link', async () => {
  const { api, wrapper, showSendingPost } = await startSendingBeforeRead()

  const notice = await showSendingPost()
  expect(document.activeElement).toBe(notice)

  api.answer(contract.feedback.read, () => ({ value: published }))
  api.emit('feedback.sending', { ...attempt, sending: false })
  await flushPromises()

  const link = wrapper.get(issueLink)
  expect(link.text()).toBe(`${de.issue} #${issue.number}`)
  expect(document.activeElement).toBe(link.element)
})

it('lässt den Fokus auf Schließen, wenn der Nutzer während des Lesens dorthin wechselt', async () => {
  const { button, showSendingPost } = await startSendingBeforeRead()
  const close = button(de.close).element
  close.focus()
  expect(document.activeElement).toBe(close)

  await showSendingPost()

  expect(document.activeElement).toBe(close)
})

it.each([de.remove, de.preview])(
  'fokussiert die Versandmeldung, wenn der fokussierte Knopf „%s“ entfällt',
  async (label) => {
    const dialog = await openDialog(draft)
    await dialog.select(draft)
    const control = dialog.button(label).element
    control.focus()
    expect(document.activeElement).toBe(control)

    const showSendingPost = await holdSendingRead(dialog)
    expect(control.isConnected).toBe(false)

    const notice = await showSendingPost()
    expect(document.activeElement).toBe(notice)
  }
)

it.each([
  { fieldName: 'title', readFails: true, moveFocus: false, outcome: 'fokussiert nach Lesefehler wieder den Titel' },
  {
    fieldName: 'description',
    readFails: true,
    moveFocus: false,
    outcome: 'fokussiert nach Lesefehler wieder die Beschreibung'
  },
  {
    fieldName: 'description',
    readFails: true,
    moveFocus: true,
    outcome: 'belässt nach Lesefehler den Fokus auf Schließen'
  },
  {
    fieldName: 'description',
    readFails: false,
    moveFocus: false,
    outcome: 'fokussiert bei schneller Ablehnung wieder die Beschreibung'
  }
] as const)('$outcome, wenn der Entwurf im Editor bleibt', async ({ fieldName, readFails, moveFocus }) => {
  const dialog = await openDialog(draft)
  const { api, button, select } = dialog
  await select(draft)
  const input = dialog[fieldName]
  const field = input().element
  field.focus()
  expect(document.activeElement).toBe(field)

  const reading = deferred<Awaited<ReturnType<typeof api.feedback.read>>>()
  api.answer(contract.feedback.read, () => reading.promise)
  api.emit('feedback.sending', { ...attempt, sending: true })
  await flushPromises()
  if (readFails) {
    reading.resolve({ reason: 'feedback-storage' })
    await flushPromises()
  }
  expect(input().element).toBe(field)
  expectDisabledControlToLoseFocus(field)

  const chosen = moveFocus ? button(de.close).element : undefined
  chosen?.focus()
  if (chosen) expect(document.activeElement).toBe(chosen)

  const returned = { value: { ...draft, revision: unclear.revision + 1 } }
  if (readFails) {
    api.answer(contract.feedback.read, () => returned)
    api.emit('feedback.sending', { ...attempt, sending: false })
  } else {
    reading.resolve(returned)
  }
  await flushPromises()

  expect(input().element).toBe(field)
  expect(field.disabled).toBe(false)
  expect(document.activeElement).toBe(chosen ?? field)
})

it.each([de.savedDraft, de.close])('fokussiert nach zwei Lesefehlern „%s“', async (destination) => {
  const { api, button, select, title } = await openDialog(draft)
  await select(draft)
  const field = title().element
  expect(document.activeElement).toBe(field)
  const chosen = destination === de.close ? button(de.close).element : undefined
  for (const sending of [true, false]) {
    const reading = deferred<Awaited<ReturnType<typeof api.feedback.read>>>()
    api.answer(contract.feedback.read, () => reading.promise)
    api.emit('feedback.sending', { ...attempt, sending })
    await flushPromises()
    if (sending) expectDisabledControlToLoseFocus(field)
    else if (chosen) {
      chosen.focus()
      expect(document.activeElement).toBe(chosen)
    }
    reading.resolve({ reason: 'feedback-storage' })
    await flushPromises()
  }
  expect(field.disabled).toBe(true)
  const recovery = button(de.savedDraft)
  expect(recovery.isVisible()).toBe(true)
  expect(recovery.element.disabled).toBe(false)
  expect(document.activeElement).toBe(chosen ?? recovery.element)
})

it.each([
  { label: de.refresh, destination: de.refresh },
  { label: de.create, destination: de.create },
  { label: 'Listenzeile', destination: 'Listenzeile' },
  { label: de.refresh, destination: de.close }
])('gibt „$label“ nach dem Nachlesen frei und fokussiert „$destination“', async ({ label, destination }) => {
  const { api, button, entry, wrapper } = await selectSendingPost()
  const listButton = () => (label === 'Listenzeile' ? entry(unclear)!.element : button(label).element)
  const control = listButton()
  control.focus()
  expect(document.activeElement).toBe(control)

  const reading = deferred<Awaited<ReturnType<typeof api.feedback.read>>>()
  api.answer(contract.feedback.read, () => reading.promise)
  api.emit('feedback.sending', { ...attempt, sending: false })
  await flushPromises()
  expectDisabledControlToLoseFocus(control)

  const chosen = destination === de.close ? button(de.close).element : undefined
  chosen?.focus()
  if (chosen) expect(document.activeElement).toBe(chosen)

  reading.resolve({ value: published })
  await flushPromises()

  expect(wrapper.get(issueLink).isVisible()).toBe(true)
  expect(listButton()).toBe(control)
  expect(control.disabled).toBe(false)
  expect(document.activeElement).toBe(chosen ?? control)
})

async function beginOwnSend() {
  const dialog = await openDialog(draft)
  const { api, button, click, select } = dialog
  const response = deferred<Awaited<ReturnType<typeof api.feedback.publish>>>()
  api.answer(contract.feedback.preview, () => ({ ok: true, value: preview }))
  api.answer(contract.feedback.publish, () => response.promise)
  await select(draft)
  await click(de.preview)

  const publish = button(de.publish).element
  publish.focus()
  expect(document.activeElement).toBe(publish)
  publish.click()
  await flushPromises()
  expect(api.feedback.publish).toHaveBeenCalledOnce()
  expect(publish.disabled).toBe(true)
  if (document.activeElement === publish) document.body.focus()
  expect(document.activeElement).toBe(document.body)

  api.feedback.read.mockClear()
  api.emit('feedback.sending', { ...attempt, sending: true })
  await nextTick()
  api.emit('feedback.sending', { ...attempt, sending: false })
  await nextTick()

  async function finish(reason: 'unclear' | 'feedback-storage') {
    response.resolve({ reason })
    await flushPromises()
  }

  return { ...dialog, finish }
}

async function lostResponse(label?: string, reason: 'unclear' | 'feedback-storage' = 'unclear') {
  const { api, button, wrapper, finish } = await beginOwnSend()
  api.answer(contract.feedback.read, () => ({ value: unclear }))
  const chosen = label ? button(label).element : undefined
  chosen?.focus()
  if (chosen) expect(document.activeElement).toBe(chosen)
  await finish(reason)

  expect(api.feedback.read).toHaveBeenCalledWith({ registration: attempt.registration, id: attempt.id })
  const notice = wrapper.get(postNotice)
  expect(notice.text()).toBe(de.unknown)
  expect(document.activeElement).toBe(chosen ?? notice.element)
  expect(button(de.check).element.disabled).toBe(false)
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
}

it('fokussiert nach ausgebliebener Antwort auf den eigenen Versand den Hinweis zum unklaren Ausgang', () =>
  lostResponse())

it.each([de.close, de.copy])('lässt nach eigener unklarer Antwort den Fokus auf „%s“', (label) => lostResponse(label))

it('fokussiert nach gescheiterter Rückstellung den Hinweis zum unklaren Ausgang', () =>
  lostResponse(undefined, 'feedback-storage'))

it.each([
  { focus: 'ohne Wechsel', label: undefined },
  { focus: 'nach Wechsel zu Schließen', label: de.close }
])('zeigt nach einem Lesefehler den bestätigten Link und wahrt den Fokus $focus', async ({ label }) => {
  const { api, button, wrapper, finish } = await beginOwnSend()
  const reread = deferred<Awaited<ReturnType<typeof api.feedback.read>>>()
  let first = true
  api.answer(contract.feedback.read, () => {
    if (!first) return reread.promise
    first = false
    return { reason: 'feedback-storage' }
  })

  await finish('unclear')
  expect(wrapper.find(issueLink).exists()).toBe(false)
  const chosen = label ? button(label).element : undefined
  chosen?.focus()
  if (chosen) expect(document.activeElement).toBe(chosen)

  reread.resolve({ value: published })
  await flushPromises()

  const link = wrapper.get(issueLink)
  expect(link.text()).toBe(`${de.issue} #${issue.number}`)
  expect(document.activeElement).toBe(chosen ?? link.element)
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
})
