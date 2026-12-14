import { cp, mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, find, findAll, inPage, innerText, keys, Key, test, waitUntil } from '../support/harness.mjs'
import { project, backToGrid } from './support/shared.mjs'
import { nordlicht } from './support/nordlicht.mjs'
import { waitForInboxFixture } from './support/inbox-fixture.mjs'

// Der Reiter „Text“ der Suche (suche/06): ripgrep findet Inhalte, auch in .scratch, Enter öffnet an der Zeile.
// Dazu die Nachrichten der Inbox-Chats (suche/08): Enter öffnet den Chat an der Nachricht.
const chatId = 'c7214167-1c9a-4203-8f5c-f945d169af2d'
const chatFixture = fileURLToPath(new URL(`../../../fixtures/agent-inbox/${chatId}`, import.meta.url))
const messageId = '5b0d6c1e-3f2a-4c8d-9e7f-1a2b3c4d5e6f'
const message = `---
schema_version: 1
id: ${messageId}
thread_id: ${chatId}
created_at: 2026-12-11T11:05:00Z
from: human:owner
to: [human:owner]
kind: message
correlation_id: ${messageId}
expects_response: false
---

Der Wetterbericht meldet Sonnenwindböen über dem Fjord.
`
nordlicht(({ openProject }) => {
  test.describe('Suche im Text', () => {
    const search = () => find('dialog.app-search')
    const lupe = () => find('header .app-search-toggle')
    const heads = () => findAll('.group-head.file .head-name', search())

    test('findet eine Zeile mit ripgrep, gruppiert je Datei, und öffnet die Datei an der Zeile', async () => {
      const lines = [
        '// Wetter',
        'export const himmel = "klar"',
        '',
        '  export const zeigt = "Polarlicht am Himmel"',
        ''
      ]
      const file = join(project, 'src', 'himmel.ts')
      const ticket = join(project, '.scratch', 'notizen', 'polar.md')
      const ignored = join(project, 'node_modules', 'paket', 'polarlicht.js')
      await mkdir(join(ticket, '..'), { recursive: true })
      await mkdir(join(ignored, '..'), { recursive: true })
      await Promise.all([
        writeFile(file, lines.join('\n')),
        writeFile(ticket, '# Notiz\n\nPolarlicht beobachten\n'),
        writeFile(ignored, 'polarlicht\n')
      ])
      try {
        await openProject()
        await lupe().click()
        await find('[role="tab"][data-tab="text"]', search()).click()
        await keys('polarlicht')
        await waitUntil(async () => (await heads().count()) === 2, { timeoutMsg: 'Die Fundstellen kamen nicht an.' })
        expect((await heads().allInnerTexts()).map((head) => head.trim()).toSorted()).toEqual(['himmel.ts', 'polar.md'])
        await expect(find('.hint', search())).toHaveText('2 Fundstellen in 2 Dateien', innerText)

        // Die Fundstelle in src/himmel.ts wählen und öffnen: Zeile 4, Spalte 24.
        const rows = await findAll('[role="option"].line', search()).allInnerTexts()
        const index = rows.findIndex((text) => text.includes('am Himmel'))
        for (let step = 0; step < index; step++) await keys(Key.ArrowDown)
        await expect(find('[role="option"][aria-selected="true"] .line-number', search())).toHaveText('4', innerText)
        await keys(Key.Enter)
        await expect(search()).not.toBeAttached()
        await expect(find('header .path')).toHaveText('src/himmel.ts', innerText)
        const offset = lines.slice(0, 3).join('\n').length + 1 + (lines[3] ?? '').indexOf('Polarlicht')
        await waitUntil(async () => {
          const caret = await inPage(() => document.querySelector('.file-preview textarea')?.selectionStart)
          return caret === offset
        })
      } finally {
        await backToGrid()
        await Promise.all([
          rm(file, { force: true }),
          rm(join(project, '.scratch', 'notizen'), { recursive: true, force: true }),
          rm(join(project, 'node_modules', 'paket'), { recursive: true, force: true })
        ])
      }
    })

    test('findet den Text einer Nachricht in einem Chat und öffnet den Chat an der Nachricht', async () => {
      const destination = join(project, '.minimap', 'chats', chatId)
      await mkdir(join(project, '.minimap', 'chats'), { recursive: true })
      try {
        await cp(chatFixture, destination, { recursive: true })
        await writeFile(join(destination, `${messageId}.md`), message)
        await openProject()
        await waitForInboxFixture(chatId, messageId)
        await lupe().click()
        await find('[role="tab"][data-tab="text"]', search()).click()
        await keys('sonnenwindböen')
        await waitUntil(async () => (await heads().allInnerTexts()).some((head) => head.trim() === 'Projektübergabe'), {
          timeoutMsg: 'Die Nachricht des Chats kam nicht an.'
        })
        await expect(find('[role="option"][aria-selected="true"] .snippet mark', search())).toHaveText(
          'Sonnenwindböen',
          innerText
        )
        await keys(Key.Enter)
        await expect(search()).not.toBeAttached()
        await expect(find('.conversation[aria-label="Projektübergabe"]')).toBeVisible()
        await waitUntil(async () => (await inPage(() => document.activeElement?.dataset?.inboxMessage)) === messageId, {
          timeoutMsg: 'Die Nachricht hat nicht den Fokus.'
        })
      } finally {
        await backToGrid()
        await rm(destination, { recursive: true, force: true })
      }
    })
  })
})
