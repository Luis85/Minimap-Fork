import { cp, mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sessionTitles } from '../fixtures/fixtures.mjs'
import { Key, expect, find, innerText, keys, test } from '../support/harness.mjs'
import { backToGrid, project } from './support/shared.mjs'
import { details, minimapDir, scratch } from './support/workflow-board.mjs'
import { nordlicht } from './support/nordlicht.mjs'

// Die Suche findet Sessions, Tickets und Chats und öffnet sie wie ein Klick (suche/03).
const chatId = 'c7214167-1c9a-4203-8f5c-f945d169af2d'
const chatFixture = fileURLToPath(new URL(`../../../fixtures/agent-inbox/${chatId}`, import.meta.url))

nordlicht(({ openProject }) => {
  test.describe('Suche: Sessions, Tickets und Chats', () => {
    const search = () => find('dialog.app-search')
    const lupe = () => find('header .app-search-toggle')
    const selected = () => find('[role="option"][aria-selected="true"]', search())

    /** Öffnet die Suche über die Lupe und tippt die Eingabe. */
    async function searchFor(input) {
      await lupe().click()
      // Die Suche lädt beim ersten Öffnen nach: erst tippen, wenn das Feld den Fokus hat.
      await expect(find('input[role="combobox"]', search())).toBeFocused()
      await keys(input)
    }

    test('eine archivierte Session: gekennzeichnet, Enter öffnet sie im Hauptbereich', async () => {
      await openProject()
      await searchFor(sessionTitles.archived)
      await expect(find('.name', selected())).toHaveText(sessionTitles.archived, innerText)
      await expect(selected()).toContainText('archiviert', innerText)
      await keys(Key.Enter)
      await expect(search()).not.toBeAttached()
      await expect(find(`h1=${sessionTitles.archived}`)).toBeVisible()
      await backToGrid()
    })

    test('„#42“ findet Ticket 42; Enter öffnet es in den Ticket-Details', async () => {
      await mkdir(join(scratch, 'ziel', 'issues'), { recursive: true })
      try {
        await writeFile(join(scratch, 'ziel', 'spec.md'), '# Ziel\n')
        await writeFile(
          join(scratch, 'ziel', 'issues', '42-gesucht.md'),
          '# 42: Gesucht\n\n**What to build:** Über die Suche.\n\n**Status:** ready-for-agent\n'
        )
        await openProject()
        await searchFor('#42')
        await expect(find('[role="tab"][aria-selected="true"]', search())).toHaveText('Tickets', innerText)
        await expect(find('.name', selected())).toHaveText('#42 Gesucht', innerText)
        await keys(Key.Enter)
        await expect(search()).not.toBeAttached()
        await expect(find('h2', details())).toHaveText('#42 Gesucht', innerText)
        await backToGrid()
      } finally {
        await rm(scratch, { recursive: true, force: true })
        await rm(minimapDir, { recursive: true, force: true })
      }
    })

    test('ein Chat: Enter öffnet ihn in der Inbox', async () => {
      const destination = join(project, '.minimap', 'chats', chatId)
      await mkdir(join(project, '.minimap', 'chats'), { recursive: true })
      try {
        await cp(chatFixture, destination, { recursive: true })
        await openProject()
        // Der kopierte Chat kommt über den Wächter in die Inbox; eine schon offene Suche beginnt mit
        // einem späteren Stand nicht neu. Unter Last in der CI kam er erst nach dem Öffnen der Suche.
        await expect(async () => {
          if (await search().isVisible()) await keys(Key.Escape)
          await searchFor('Projektübergabe')
          await expect(find('.name', selected())).toHaveText('Projektübergabe', { ...innerText, timeout: 3_000 })
        }).toPass({ timeout: 30_000 })
        await keys(Key.Enter)
        await expect(search()).not.toBeAttached()
        await expect(find('.conversation[aria-label="Projektübergabe"]')).toBeVisible()
        // Die Inbox merkt sich die offene Unterhaltung; sonst bleibt die Liste für fake/40 verborgen.
        await find('.conversation button[aria-label="Zurück zur Liste"]').click()
        await expect(find('.chat-item*=Projektübergabe')).toBeVisible()
        await backToGrid()
      } finally {
        await rm(destination, { recursive: true, force: true })
      }
    })
  })
})
