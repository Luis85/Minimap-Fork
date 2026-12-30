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

it.each(['de', 'en'] as const)(
  'zeigt bei der Zustimmung (%s) Erwähnungen und unsichtbare Zeichen ohne den Text zu ändern',
  async (language) => {
    const { api, wrapper, button, click, select } = await openDialog(draft)
    setLanguage(language)
    const words = language === 'de' ? de : en
    const title = 'Vor\u200bnach'
    const body = '<!-- Kommentar -->\n@lea\u202e <b>Text</b>'
    const post = { ...preview.post, title, body }
    api.answer(contract.feedback.preview, () => ({ ok: true, value: { ...preview, post } }))
    api.answer(contract.clipboard.writeText, () => ({ ok: true }))
    await select(draft)
    await click(words.preview)

    const info = wrapper.get('#feedback-post-info')
    expect(info.isVisible()).toBe(true)
    expect(info.text()).toContain(words.publicNote)
    expect(info.text()).toContain(words.mentions)
    expect(info.text()).toContain(words.hiddenCharacters)
    expect(button(words.publish).attributes('aria-describedby')).toBe('feedback-post-info')
    expect(wrapper.get('#feedback-post-title').text()).toBe('Vor⟦U+200B⟧nach')
    expect(wrapper.get('pre').element.textContent).toBe('<!-- Kommentar -->\n@lea⟦U+202E⟧ <b>Text</b>')
    expect(wrapper.find('pre b').exists()).toBe(false)
    await click(words.copy)
    expect(api.clipboard.writeText).toHaveBeenCalledExactlyOnceWith(title + '\n\n' + body)
    expect(api.feedback.publish).not.toHaveBeenCalled()
  }
)

it.each(['de', 'en'] as const)('warnt in %s bei Kontonamen mit innerem Unterstrich', async (language) => {
  const { api, wrapper, click, select } = await openDialog(draft)
  setLanguage(language)
  const words = language === 'de' ? de : en
  const post = { ...preview.post, title: 'Frage an @octo_corp', body: 'Nur Text' }
  api.answer(contract.feedback.preview, () => ({ ok: true, value: { ...preview, post } }))
  await select(draft)
  await click(words.preview)
  expect(wrapper.get('#feedback-post-info').text()).toContain(words.mentions)
  expect(wrapper.get('#feedback-post-title').text()).toBe(post.title)
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it('prüft den Titel auf Erwähnungen, ohne die Kontoanzeige mitzuzählen', async () => {
  const { wrapper, api, click, select } = await openDialog(draft)
  setLanguage('de')
  const plain = { ...preview.post, body: 'Nur Text' }
  api.answer(contract.feedback.preview, () => ({ ok: true, value: { ...preview, post: plain } }))
  await select(draft)
  await click(de.preview)
  expect(wrapper.text()).toContain('@' + plain.author.login)
  expect(wrapper.text()).not.toContain(de.mentions)
  expect(wrapper.text()).not.toContain(de.hiddenCharacters)
  await click(de.edit)
  const post = { ...plain, title: 'Frage an @team' }
  api.answer(contract.feedback.preview, () => ({ ok: true, value: { ...preview, post } }))
  await click(de.preview)
  expect(wrapper.text()).toContain(de.mentions)
  expect(wrapper.text()).not.toContain(de.hiddenCharacters)
})

it('unterscheidet ausgeschriebene Marker von 257 unsichtbaren Zeichen im Dialog', async () => {
  const { wrapper, api, click, select } = await openDialog(draft)
  const title = 'Vor\u200bnach'
  const invisible = 'a\u200B'.repeat(257)
  const literal = 'a⟦U+200B⟧'.repeat(257)
  let body = invisible
  api.answer(contract.feedback.preview, () => ({
    ok: true,
    value: { ...preview, post: { ...preview.post, title, body } }
  }))
  api.answer(contract.clipboard.writeText, () => ({ ok: true }))
  await select(draft)
  await click(de.preview)

  const first = wrapper.get('pre').element.textContent
  expect(first).toBe(literal)
  expect(wrapper.get('#feedback-post-info').text()).not.toContain('als ⟦⟦')
  await click(de.copy)
  expect(api.clipboard.writeText).toHaveBeenNthCalledWith(1, title + '\n\n' + invisible)
  await click(de.edit)
  body = literal
  await click(de.preview)

  expect(wrapper.get('pre').element.textContent).not.toBe(first)
  expect(wrapper.get('pre').element.textContent).toBe('a⟦⟦U+200B⟧'.repeat(257))
  expect(wrapper.get('#feedback-post-info').text()).toContain('als ⟦⟦')
  expect(wrapper.get('#feedback-post-info').text()).toContain(de.copy)
  await click(de.copy)
  expect(api.clipboard.writeText).toHaveBeenNthCalledWith(2, title + '\n\n' + literal)
})

it('warnt im Dialog vor einer Markdown-Erwähnung mit Unterstrichen', async () => {
  const { wrapper, api, click, select } = await openDialog(draft)
  const post = { ...preview.post, title: 'Bitte __@lea__ fragen.', body: 'Nur Text' }
  api.answer(contract.feedback.preview, () => ({ ok: true, value: { ...preview, post } }))
  await select(draft)
  await click(de.preview)

  expect(wrapper.get('#feedback-post-info').text()).toContain(de.mentions)
})

it('fokussiert zuerst den öffentlichen Hinweis am Anfang der Vorschau', async () => {
  const { wrapper } = await openPreview()
  const notice = wrapper.get('#feedback-post-info > p')

  expect(notice.text()).toBe(de.publicNote)
  expect(notice.isVisible()).toBe(true)
  expect(document.activeElement).toBe(notice.element)
})

it('fokussiert zuerst den Hinweis auf den unklaren Versand', async () => {
  const { wrapper, select } = await openDialog(unclear)
  await select(unclear)
  const notice = wrapper.get('#feedback-post-info > p')

  expect(notice.text()).toBe(de.unknown)
  expect(notice.isVisible()).toBe(true)
  expect(document.activeElement).toBe(notice.element)
})

type Dialog = Awaited<ReturnType<typeof openDialog>>

const languages = ['de', 'en'] as const
type Language = (typeof languages)[number]
const catalogs = { de, en }
const accountLabels = {
  de: { account: 'GitHub-Konto', previewAccount: 'Konto in der Vorschau', publishedBy: 'Veröffentlicht von' },
  en: { account: 'GitHub account', previewAccount: 'Account in the preview', publishedBy: 'Published by' }
}

async function openPreview(language: Language = 'de') {
  const dialog = await openDialog(draft)
  setLanguage(language)
  const words = catalogs[language]
  dialog.api.answer(contract.feedback.preview, () => ({ ok: true, value: preview }))
  await dialog.select(draft)
  await dialog.click(words.preview)
  expect(dialog.wrapper.text()).toContain(`@${expected.login}`)
  expectAccount(dialog.wrapper, accountLabels[language].account, expected.login)
  expect(dialog.wrapper.find('[role="alert"]').exists()).toBe(false)
  expect(dialog.api.feedback.publish).not.toHaveBeenCalled()
  return dialog
}

function expectAccount(wrapper: Dialog['wrapper'], label: string, login: string) {
  const accountLabel = wrapper.get('#feedback-post-info dl dt:last-of-type')
  const accountLogin = wrapper.get('#feedback-post-info dl dt:last-of-type + dd')
  expect(accountLabel.isVisible()).toBe(true)
  expect(accountLabel.text()).toBe(label)
  expect(accountLogin.isVisible()).toBe(true)
  expect(accountLogin.text()).toBe(`@${login}`)
}

function expectIssueLink(wrapper: Dialog['wrapper']) {
  const links = wrapper.findAll('a').filter((link) => /#42\b/.test(link.text()))
  expect(links).toHaveLength(1)
  expect(links[0]!.attributes('href')).toBe(issue.url)
  expect(links[0]!.isVisible()).toBe(true)
}

function expectPreviewAccountWithIssue(wrapper: Dialog['wrapper'], language: Language) {
  const labels = accountLabels[language]
  expectIssueLink(wrapper)
  expectAccount(wrapper, labels.previewAccount, expected.login)
  expect(wrapper.text()).not.toContain(labels.publishedBy)
}

function expectDifferentAuthor(wrapper: Dialog['wrapper'], language: Language = 'de') {
  const words = catalogs[language]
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
  expectAccount(wrapper, accountLabels[language].publishedBy, actual.login)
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
  expectAccount(wrapper, accountLabels.de.publishedBy, expected.login)
})

it.each(languages)(
  'zeigt nach erfolgreicher Veröffentlichung ohne belegten Autor in %s das Vorschaukonto',
  async (language) => {
    const { wrapper, api, click } = await openPreview(language)
    const words = catalogs[language]
    api.answer(contract.feedback.publish, () => ({ ok: true, value: { draft: published } }))

    await click(words.publish)

    expect(wrapper.get('[role="status"]').text()).toBe(words.published)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expectPreviewAccountWithIssue(wrapper, language)
  }
)

it.each([
  ['de', de],
  ['en', en]
] as const)('nennt bei abweichendem Autor nach dem Klick in %s beide Konten am Issue-Link', async (language, words) => {
  const { wrapper, api, click } = await openPreview(language)
  api.answer(contract.feedback.publish, () => ({ ok: true, value: { draft: postedByOther } }))

  await click(words.publish)

  expect(wrapper.get('[role="status"]').text()).toBe(words.published)
  expectDifferentAuthor(wrapper, language)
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

it.each(languages)(
  'zeigt die beiden Konten und den Link erneut beim Öffnen des veröffentlichten Entwurfs in %s',
  async (language) => {
    const { wrapper, api, select, click } = await openDialog(postedByOther)
    setLanguage(language)
    const words = catalogs[language]
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)

    await select(postedByOther)

    expect(wrapper.get('[role="status"]').text()).toBe(words.published)
    expectDifferentAuthor(wrapper, language)
    expect(api.feedback.publish).not.toHaveBeenCalled()
    await click(words.create)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.find('a').exists()).toBe(false)
  }
)

it.each(languages)(
  'zeigt beim Wiederöffnen ohne belegten Autor in %s das Vorschaukonto am Issue-Link',
  async (language) => {
    const { wrapper, api, select } = await openDialog(published)
    setLanguage(language)

    await select(published)

    expect(wrapper.get('[role="status"]').text()).toBe(catalogs[language].published)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expectPreviewAccountWithIssue(wrapper, language)
    expect(api.feedback.publish).not.toHaveBeenCalled()
  }
)

it.each(languages)('zeigt beide Konten am Issue-Link auch mit ungesichertem Beleg in %s', async (language) => {
  const { wrapper, api, click, button } = await openPreview(language)
  const words = catalogs[language]
  api.answer(contract.feedback.publish, () => ({
    ok: true,
    value: { draft: unclear, unsaved: { issue, postedBy: actual } }
  }))

  await click(words.publish)

  expect(wrapper.get('[role="status"]').text()).toBe(words.published)
  expect(wrapper.text()).toContain(words.receipt)
  expect(document.activeElement).toBe(wrapper.get('#feedback-post-info > p').element)
  expect(button(words.saveLink).element.disabled).toBe(false)
  expectDifferentAuthor(wrapper, language)
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
})

it.each(languages)(
  'zeigt am ungesicherten Issue-Link ohne belegten Autor in %s das Vorschaukonto',
  async (language) => {
    const { wrapper, api, click, button } = await openPreview(language)
    const words = catalogs[language]
    api.answer(contract.feedback.publish, () => ({ ok: true, value: { draft: unclear, unsaved: { issue } } }))

    await click(words.publish)

    expect(wrapper.get('[role="status"]').text()).toBe(words.published)
    expect(wrapper.get('[role="alert"]').text()).toBe(words.receipt)
    expect(button(words.saveLink).element.disabled).toBe(false)
    expectPreviewAccountWithIssue(wrapper, language)
    expect(api.feedback.reconcile).not.toHaveBeenCalled()
  }
)
