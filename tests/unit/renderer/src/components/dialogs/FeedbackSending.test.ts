/** Versand aus einem anderen Fenster und sein Ausgang im geöffneten Feedbackdialog (release/08). */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import { summaryOf } from '@src/renderer/src/frame/feedback'
import { contract } from '@src/shared/contract'
import { refOf, type FeedbackDraft } from '@src/shared/feedback'
import { feedback as de } from '@src/shared/i18n/de/feedback'
import { feedback as en } from '@src/shared/i18n/en/feedback'
import { unmountLeftovers } from '@tests/unit/mount'
import { draft, issue, preview, published, unclear } from '../../stores/feedback.testutil'
import { openDialog } from './feedback-dialog.testutil'

afterEach(unmountLeftovers)

const registration = 7
const headerStatus = 'header [role="status"]'
const post = 'section[aria-labelledby="feedback-post-title"]'
const liveRow = { ...summaryOf(unclear), sending: true as const }

it.each([
  ['de', de, 'Sendet …'],
  ['en', en, 'Sending…']
] as const)(
  'zeigt laufenden fremden Versand in %s und lässt andere Entwürfe offen',
  async (language, words, sending) => {
    const other = {
      ...draft,
      id: '84afb875-96f9-4add-ac08-91eab831e4cb',
      fields: { ...draft.fields, title: 'Anderer Entwurf', description: 'Text des anderen Entwurfs' }
    }
    const { wrapper, api, click, entry, select, button, description } = await openDialog(unclear, other)
    setLanguage(language)
    await flushPromises()
    api.answer(contract.feedback.list, () => ({ value: [liveRow, summaryOf(other)] }))
    api.answer(contract.feedback.read, ({ id }) =>
      id === unclear.id ? { value: unclear, sending: true } : { value: other }
    )
    api.answer(contract.clipboard.writeText, () => ({ ok: true }))

    await click(words.refresh)

    expect(api.feedback.read).not.toHaveBeenCalled()
    expect(entry(unclear)!.get('small').text()).toBe(sending)
    expect(entry(other)!.get('small').text()).toBe(words.draft)

    await select(unclear)

    expect(wrapper.get(headerStatus).text()).toBe(sending)
    const contribution = wrapper.get(post)
    const notice = contribution.findAll('p').find((line) => line.text() === sending)
    expect(notice?.isVisible()).toBe(true)
    expect(contribution.text()).not.toContain(words.unknown)
    expect(contribution.text()).not.toContain(words.unknownHelp)
    expect(button(words.check)).toBeUndefined()
    expect(button(words.remove)).toBeUndefined()
    await click(words.copy)
    expect(api.clipboard.writeText).toHaveBeenCalledExactlyOnceWith(`${preview.post.title}\n\n${preview.post.body}`)

    await select(other)

    expect(description().element.value).toBe(other.fields.description)
    expect(wrapper.get(headerStatus).text()).toBe(words.saved)

    await select(unclear)
    await click(words.close)

    expect(wrapper.emitted('close')).toHaveLength(1)
  }
)

async function observeAttempt() {
  const dialog = await openDialog(draft)
  const { api, select } = dialog
  await select(draft)
  api.answer(contract.feedback.list, () => ({ value: [liveRow] }))
  api.answer(contract.feedback.read, () => ({ value: unclear, sending: true }))
  const attempt = { registration, ...refOf(unclear) }
  api.emit('feedback.sending', { ...attempt, sending: true })
  await flushPromises()

  async function finish(result: FeedbackDraft) {
    api.answer(contract.feedback.list, () => ({ value: [summaryOf(result)] }))
    api.answer(contract.feedback.read, () => ({ value: result }))
    api.emit('feedback.sending', { ...attempt, sending: false })
    await flushPromises()
  }

  return { ...dialog, finish }
}

it('zeigt den bestätigten Link automatisch nach dem Ende des fremden Versands', async () => {
  const { wrapper, entry, finish } = await observeAttempt()
  expect(wrapper.get(headerStatus).text()).toBe('Sendet …')
  expect(wrapper.get(post).get('pre').text()).toBe(preview.post.body)

  await finish(published)

  expect(wrapper.get(headerStatus).text()).toBe(de.published)
  expect(entry(published)!.get('small').text()).toBe(de.published)
  const link = wrapper.get(`a[href="${issue.url}"]`)
  expect(link.isVisible()).toBe(true)
  expect(link.text()).toBe(`${de.issue} #${issue.number}`)
})

it('zeigt nach dem Ende ohne GitHub-Antwort wieder Unklar und wartet auf eine bewusste Suche', async () => {
  const { api, wrapper, button, entry, finish } = await observeAttempt()
  expect(entry(unclear)!.get('small').text()).toBe('Sendet …')
  api.feedback.read.mockClear()

  await finish(unclear)

  expect(api.feedback.read).toHaveBeenCalledWith({ registration, id: unclear.id })
  expect(entry(unclear)!.get('small').text()).toBe(de.unclear)
  expect(wrapper.get(post).text()).toContain(de.unknownHelp)
  expect(button(de.check).element.disabled).toBe(false)
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
  expect(api.feedback.publish).not.toHaveBeenCalled()
})
