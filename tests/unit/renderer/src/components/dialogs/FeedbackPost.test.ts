/** Das bestätigte GitHub-Konto und der tatsächliche Autor im Feedback-Dialog (release/08). */
import { afterEach, expect, it } from 'vitest'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import { contract } from '@src/shared/contract'
import { refOf, type FeedbackDraft } from '@src/shared/feedback'
import { feedback as de } from '@src/shared/i18n/de/feedback'
import { feedback as en } from '@src/shared/i18n/en/feedback'
import { unmountLeftovers } from '@tests/unit/mount'
import { draft, issue, preview, published, unclear } from '../../stores/feedback.testutil'
import { openDialog } from './feedback-dialog.testutil'

afterEach(unmountLeftovers)

const expected = preview.post.author
const actual = { id: 9, login: 'anderer' }
const postedByOther: FeedbackDraft = {
  ...published,
  status: { kind: 'published', post: preview.post, issue, postedBy: actual }
}

type Dialog = Awaited<ReturnType<typeof openDialog>>

async function openPreview(language: 'de' | 'en' = 'de') {
  const dialog = await openDialog(draft)
  setLanguage(language)
  const words = language === 'de' ? de : en
  dialog.api.answer(contract.feedback.preview, () => ({ ok: true, value: preview }))
  await dialog.select(draft)
  await dialog.click(words.preview)
  expect(dialog.wrapper.text()).toContain(`@${expected.login}`)
  expect(dialog.wrapper.find('[role="alert"]').exists()).toBe(false)
  expect(dialog.api.feedback.publish).not.toHaveBeenCalled()
  return dialog
}

function expectIssueLink(wrapper: Dialog['wrapper']) {
  const links = wrapper.findAll('a').filter((link) => /#42\b/.test(link.text()))
  expect(links).toHaveLength(1)
  expect(links[0]!.attributes('href')).toBe(issue.url)
  expect(links[0]!.isVisible()).toBe(true)
}

function expectDifferentAuthor(wrapper: Dialog['wrapper'], words: Pick<typeof de, 'differentAuthor'> = de) {
  const alerts = wrapper.findAll('[role="alert"]')
  const authorAlerts = alerts.filter((alert) => alert.text().includes(`@${actual.login}`))
  expect(
    authorAlerts.map((alert) => alert.text()),
    'Hinweis auf den tatsächlichen Autor'
  ).toHaveLength(1)
  const [alert] = authorAlerts
  expect(alert!.text()).toContain(`@${expected.login}`)
  expect(alert!.text()).toContain(words.differentAuthor(expected.login, actual.login))
  expect(alert!.isVisible()).toBe(true)
  expect(alert!.get('a').text()).toMatch(/#42\b/)
  expect(alert!.get('a').attributes('href')).toBe(issue.url)
  expectIssueLink(wrapper)
}

it('zeigt beim bestätigten Konto den Issue-Link ohne Kontohinweis', async () => {
  const { wrapper, api, click } = await openPreview()
  const result: FeedbackDraft = {
    ...published,
    status: { kind: 'published', post: preview.post, issue, postedBy: expected }
  }
  api.answer(contract.feedback.publish, () => ({ ok: true, value: { draft: result } }))

  await click(de.publish)

  expect(api.feedback.publish).toHaveBeenCalledExactlyOnceWith({ ...refOf(draft), token: preview.token })
  expect(wrapper.get('[role="status"]').text()).toBe(de.published)
  expect(wrapper.text()).toContain(`@${expected.login}`)
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  expectIssueLink(wrapper)
})

it.each([
  ['de', de],
  ['en', en]
] as const)('nennt bei abweichendem Autor nach dem Klick in %s beide Konten am Issue-Link', async (language, words) => {
  const { wrapper, api, click } = await openPreview(language)
  api.answer(contract.feedback.publish, () => ({ ok: true, value: { draft: postedByOther } }))

  await click(words.publish)

  expect(wrapper.get('[role="status"]').text()).toBe(words.published)
  expectDifferentAuthor(wrapper, words)
})

it('zeigt nach einem vor dem Versand erkannten Kontowechsel den Entwurf und die Fehlermeldung', async () => {
  const { wrapper, api, click, description, button } = await openPreview()
  api.answer(contract.feedback.publish, () => ({ reason: 'account-changed' }))
  const restored = { ...draft, revision: 3 }
  api.answer(contract.feedback.read, () => ({ value: restored }))

  await click(de.publish)

  expect(api.feedback.publish).toHaveBeenCalledExactlyOnceWith({ ...refOf(draft), token: preview.token })
  expect(wrapper.get('[role="alert"]').text()).toBe(de.errors['account-changed'])
  expect(wrapper.get('[role="status"]').text()).toBe(de.saved)
  expect(wrapper.find('a').exists()).toBe(false)
  expect(wrapper.text()).not.toContain(de.published)
  expect(wrapper.text()).not.toContain(de.publish)
  expect(description().element.value).toBe(draft.fields.description)
  expect(button(de.preview).element.disabled).toBe(false)
})

it.each([
  ['de', de],
  ['en', en]
] as const)('erklärt in %s ein anderes Konto auch bei gleichem Anmeldenamen', async (language, words) => {
  const { wrapper, api, click } = await openPreview(language)
  const postedBy = { ...expected, id: actual.id }
  const result: FeedbackDraft = {
    ...published,
    status: { kind: 'published', post: preview.post, issue, postedBy }
  }
  api.answer(contract.feedback.publish, () => ({ ok: true, value: { draft: result } }))
  await click(words.publish)
  const alert = wrapper.get('[role="alert"]')
  expect(alert.text()).not.toContain(words.differentAuthor(expected.login, expected.login))
  expect(alert.text()).toContain(words.differentAccount(expected.login))
  expect(alert.get('a').attributes('href')).toBe(issue.url)
  expectIssueLink(wrapper)
})

it('zeigt eine Umbenennung desselben Kontos mit beiden Namen', async () => {
  const { wrapper, api, click } = await openPreview()
  const postedBy = { ...expected, login: actual.login }
  const result: FeedbackDraft = {
    ...published,
    status: { kind: 'published', post: preview.post, issue, postedBy }
  }
  api.answer(contract.feedback.publish, () => ({ ok: true, value: { draft: result } }))
  await click(de.publish)
  expectDifferentAuthor(wrapper)
})

it('zeigt die beiden Konten und den Link erneut beim Öffnen des veröffentlichten Entwurfs', async () => {
  const { wrapper, api, select, click } = await openDialog(postedByOther)
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)

  await select(postedByOther)

  expect(wrapper.get('[role="status"]').text()).toBe(de.published)
  expectDifferentAuthor(wrapper)
  expect(api.feedback.publish).not.toHaveBeenCalled()
  await click(de.create)
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  expect(wrapper.find('a').exists()).toBe(false)
})

it('zeigt beide Konten am Issue-Link auch mit ungesichertem Beleg', async () => {
  const { wrapper, api, click, button } = await openPreview()
  api.answer(contract.feedback.publish, () => ({
    ok: true,
    value: { draft: unclear, unsaved: { issue, postedBy: actual } }
  }))

  await click(de.publish)

  expect(wrapper.get('[role="status"]').text()).toBe(de.published)
  expect(wrapper.text()).toContain(de.receipt)
  expect(button(de.saveLink).element.disabled).toBe(false)
  expectDifferentAuthor(wrapper)
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
})
