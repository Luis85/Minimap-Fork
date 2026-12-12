import { showInbox, snapshot } from './support/inbox-fixture.mjs'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, find, test } from '../support/harness.mjs'
import { nordlicht } from './support/nordlicht.mjs'
import { project } from './support/shared.mjs'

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
      await showInbox()
      await find('button=Neue Unterhaltung', find('.inbox')).click()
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
      await expect(find('.chat-item*=Erste Frage')).toBeVisible()
      await find('button*=Abbrechen', find('.chat-ignore-question')).click()
      const created = (await snapshot()).threads.find((t) => t.title === 'Erste Frage')
      expect(created?.schemaVersion).toBe(2)
      expect(created?.messages[0]?.from).toBe('human:owner')
      await find('.composer textarea').fill('Zweite Frage')
      await find('.composer textarea').press('Control+Enter')
      await expect(find('.timeline*=Zweite Frage')).toBeVisible()
      await find('.chat-actions button[aria-label="Weitere Aktionen"]').click()
      await find('button=Archivieren …', find('.chat-menu')).click()
      await find('button=Archivieren', find('.chat-archive-question')).click()
      await find('.view-options').click()
      await find('[data-filter=archive]').click()
      await expect(find('.chat-item*=Erste Frage')).toBeVisible()
      await find('button=Löschen …', find('.archive-actions')).click()
      await find('button=Endgültig löschen', find('.chat-delete-question')).click()
      await expect(find('.chat-item*=Erste Frage')).not.toBeAttached()
    } finally {
      await rm(profilePath, { force: true })
    }
  })
})
