import { showInboxMessages, selectInboxMessages, snapshot } from '../support/inbox-fixture.mjs'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, find, inPage, test } from '../support/harness.mjs'
import { nordlicht } from '../support/nordlicht.mjs'
import { project } from '../support/shared.mjs'

const profile = `---
schema_version: 1
id: inbox-e2e-reviewer
name: Prüfer
activation: manual
allowed_targets: [human:owner]
---
`

nordlicht(({ openProject }) => {
  test('legt einen Chat an, sendet, archiviert und löscht ihn nach Bestätigung', async () => {
    const agents = join(project, '.minimap', 'agents')
    const profilePath = join(agents, 'inbox-e2e-reviewer.md')
    await mkdir(agents, { recursive: true })
    await writeFile(profilePath, profile)
    try {
      await openProject()
      await showInboxMessages()
      const originalIds = new Set((await snapshot()).threads.map(({ id }) => id))
      const ignoreOffered = !originalIds.size && (await inPage(() => window.minimap.inbox.ignoreOffered()))
      const published = async () =>
        (await snapshot()).threads.find((t) => !originalIds.has(t.id) && t.title === 'Erste Frage')
      await find('.inbox').getByRole('button', { name: 'Neue Unterhaltung', exact: true }).click()
      await expect(find('.new-inbox-chat textarea')).toBeFocused()
      await find('.new-inbox-chat textarea').fill('Erste Frage')
      await find('.new-inbox-chat summary').click()
      const trigger = find('.new-inbox-chat .reference-picker > button')
      await trigger.scrollIntoViewIfNeeded()
      const before = await trigger.boundingBox()
      await trigger.click()
      const popup = find('.new-inbox-chat .reference-options')
      await expect(popup).toBeVisible()
      expect(await trigger.boundingBox()).toEqual(before)
      const bounds = await popup.boundingBox()
      expect(bounds?.y).toBeGreaterThanOrEqual(0)
      await popup.locator('input').press('Escape')
      await expect(popup).not.toBeVisible()
      await expect(find('.participant*=Prüfer', find('.new-inbox-chat'))).toBeVisible()
      await find('.participant*=Prüfer', find('.new-inbox-chat')).locator('input').check()
      await find('button=Senden', find('.new-inbox-chat')).click()
      await expect.poll(async () => (await published())?.messages[0]?.body.trim()).toBe('Erste Frage')
      const created = await published()
      expect(created?.schemaVersion).toBe(2)
      expect(created?.messages[0]?.from).toBe('human:owner')
      if (ignoreOffered) {
        const ignore = find('.chat-ignore-question')
        await ignore.getByRole('button', { name: /^Abbrechen\b/ }).click()
        await expect(ignore).not.toBeAttached()
      }
      await selectInboxMessages()
      const row = find('.chat-list').getByRole('button', { name: /Erste Frage/ })
      await expect(row).toBeVisible()
      await row.click()
      await find('.composer textarea').fill('Zweite Frage')
      await find('.composer textarea').press('Control+Enter')
      await expect(find('.timeline*=Zweite Frage')).toBeVisible()
      await find('.chat-actions button[aria-label="Weitere Aktionen"]').click()
      await find('button=Archivieren …', find('.chat-menu')).click()
      await find('button=Archivieren', find('.chat-archive-question')).click()
      await expect.poll(async () => (await published())?.lifecycle).toBe('archived')
      await selectInboxMessages()
      await find('.view-options').click()
      await find('[data-filter=archive]').click()
      await expect(row).toBeVisible()
      await row.click()
      await find('button=Löschen …', find('.archive-actions')).click()
      await find('button=Endgültig löschen', find('.chat-delete-question')).click()
      await expect(find('.chat-item*=Erste Frage')).not.toBeAttached()
      await expect.poll(async () => (await snapshot()).threads.some((t) => t.id === created?.id)).toBe(false)
    } finally {
      await rm(profilePath, { force: true })
    }
  })
})
