// Liste der Seitenleiste unter Inbox (app-rahmen/71): Inbox im Ribbon wählen und einen Eintrag aus „Braucht dich“
// in der Seitenleiste öffnen; der offene Eintrag trägt `aria-current`, eine übrige Unterhaltung öffnet ebenso.
import { expect, find, test } from '../support/harness.mjs'
import { inboxFixture, owner, qaAgent, waitForInboxFixture } from '../support/inbox-fixture.mjs'
import { nordlicht } from '../support/nordlicht.mjs'
import { choose } from '../support/session-tree.mjs'

const panel = () => find('#sidebar-panel-inbox')
const row = (title) => find(`li[data-key]*=${title}`, panel())

nordlicht(({ openProject }) => {
  test('Seitenleiste: Inbox im Ribbon wählen, einen Eintrag in der Seitenleiste öffnen (app-rahmen/71)', async () => {
    const fixture = inboxFixture()
    try {
      const asking = await fixture.thread('Seitenleiste fragt')
      const question = await fixture.message(asking, 'Freigabe erteilen?', {
        kind: 'question',
        from: qaAgent,
        to: [owner]
      })
      const chatting = await fixture.thread('Seitenleiste plaudert')
      const note = await fixture.message(chatting, 'Nur zur Info.', {
        kind: 'message',
        from: qaAgent,
        to: [owner],
        expects_response: false
      })
      await openProject()
      await waitForInboxFixture(asking.id, question)
      await waitForInboxFixture(chatting.id, note)
      await choose('inbox')
      await expect(panel()).toBeVisible()
      // „Braucht dich“ steht als Wort über dem Eintrag, die übrigen darunter.
      await expect(find('h3=Braucht dich', panel())).toBeVisible()
      await expect(find('h3=Weitere Unterhaltungen', panel())).toBeVisible()
      await expect(row('Seitenleiste fragt')).not.toHaveAttribute('aria-current')
      await row('Seitenleiste fragt').click()
      await expect(find('h1=Inbox')).toBeVisible()
      await expect(find(`[data-inbox-message="${question}"]`)).toBeVisible()
      await expect(row('Seitenleiste fragt')).toHaveAttribute('aria-current', 'true')
      // Ein Tabstopp: Die Liste beginnt am offenen Eintrag.
      await expect(row('Seitenleiste fragt')).toHaveAttribute('tabindex', '0')
      await row('Seitenleiste plaudert').click()
      await expect(row('Seitenleiste plaudert')).toHaveAttribute('aria-current', 'true')
      await expect(row('Seitenleiste fragt')).not.toHaveAttribute('aria-current')
    } finally {
      await fixture.cleanup()
      // Der Bereich bleibt im Profil: Dateien wieder einstellen, damit die Fälle danach nicht betroffen sind.
      await choose('explorer')
    }
  })
})
