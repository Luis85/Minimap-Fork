import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, find, findAll, inPage, innerText, keys, Key, test, waitUntil } from '../support/harness.mjs'
import { project, backToGrid } from './support/shared.mjs'
import { nordlicht } from './support/nordlicht.mjs'

// Der Reiter „Text“ der Suche (suche/06): ripgrep findet Inhalte, auch in .scratch, Enter öffnet an der Zeile.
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
  })
})
