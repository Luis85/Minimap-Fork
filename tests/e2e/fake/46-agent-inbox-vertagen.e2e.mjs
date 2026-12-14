import { expect, find, findAll, inPage, test } from '../support/harness.mjs'
import { nordlicht } from '../support/nordlicht.mjs'
import {
  inboxFixture,
  openInbox,
  selectInboxMessages,
  owner,
  qaAgent,
  deliverySnapshot
} from '../support/inbox-fixture.mjs'

nordlicht(({ openProject }) => {
  test('vertagt einen Suchtreffer und stellt genau diese Frage bei Fälligkeit einmal zurück', async () => {
    const fixture = inboxFixture()
    try {
      const thread = await fixture.thread('Wiedervorlage')
      const messageId = await fixture.message(thread, 'Wiederanlauf prüfen?', {
        kind: 'question',
        from: qaAgent,
        to: [owner]
      })
      await openProject()
      await openInbox()
      await selectInboxMessages()
      await find('.chat-pane .search').fill('type:question Wiederanlauf')
      await find('.chat-item*=Wiedervorlage').click()
      const question = find(`[data-inbox-message="${messageId}"]`)
      await question.getByRole('button', { name: 'Vertagen …' }).click()
      await find('[data-delay=half]').click()
      await expect(question.locator('.waiting')).toBeVisible()
      await selectInboxMessages()
      await find('.view-options').click()
      await find('[data-filter=later]').click()
      await expect(findAll('.chat-item*=Wiedervorlage')).toHaveCount(1)
      // Den Benutzerpfad zum Vertagen oben testen. Die zweite Frist für die Probe über denselben IPC verkürzen.
      const changed = await inPage(
        ({ threadId, messageId }) => window.minimap.inbox.defer({ threadId, messageId, until: Date.now() + 1500 }),
        { threadId: thread.id, messageId }
      )
      expect(changed).toBe(true)
      await find('button*=Braucht dich', find('.filter-options')).click()
      await expect(findAll('.chat-item*=Wiedervorlage')).toHaveCount(1)
      await find('.chat-list')
        .getByRole('button', { name: /Wiedervorlage/ })
        .click()
      await expect(question.locator('.inbox-question')).toBeVisible()
      expect((await deliverySnapshot()).deliveries.some((row) => row.messageId === messageId)).toBe(false)
    } finally {
      await fixture.cleanup()
    }
  })
})
