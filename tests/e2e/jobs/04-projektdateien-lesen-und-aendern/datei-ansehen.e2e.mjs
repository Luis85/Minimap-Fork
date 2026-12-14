// Job 04 „Projektdateien lesen und ändern“, Use Case 1 (job.md). Echt sind Dateiwächter, Vorschau im
// Hauptprozess und Zwischenablage; die Datei von außen schreibt die Journey selbst.
import { rm } from 'node:fs/promises'
import { liveFilename } from '../../fixtures/fixtures.mjs'
import { Key, byRole, expect, inPage, keys, test } from '../../support/harness.mjs'
import { host } from '../../support/driver.mjs'
import { closeOtherFields, copyWholePreview, expectGrid, preview } from '../../support/shared.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { ausgangslage, fileRow, inProject, showFiles } from './ausgangslage.mjs'

/** Breiten im gerenderten Markdown: Füllt der Artikel die Vorschau, und füllen seine Blöcke ihn? */
const markdownWidths = () =>
  inPage(() => {
    const body = document.querySelector('[aria-label="Inhalt der Datei"]')
    const article = body.querySelector('article')
    const style = getComputedStyle(article)
    const inner = article.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
    const narrower = ['h1', 'p', 'ul', 'pre'].filter(
      (tag) => Math.abs(article.querySelector(tag).getBoundingClientRect().width - inner) > 2
    )
    return { fills: article.getBoundingClientRect().width >= body.clientWidth - 2, narrower, inner }
  })
/** Ob die Vorschau, ihre Tabelle oder deren letzte Zelle waagerecht über den Rand ragt. */
const tableOverflows = () =>
  inPage(() => {
    const cell = document.querySelector('[aria-label="Inhalt der Datei"] article td:last-child')
    const table = cell.closest('table')
    const body = table.closest('[aria-label="Inhalt der Datei"]')
    return [cell, table, body].some((element) => element.scrollWidth > element.clientWidth + 1)
  })

const wide = [
  '---',
  'titel: Breite',
  '---',
  '',
  '# Überschrift',
  '',
  'Ein langer Absatz, der ohne Lesebreite über die ganze Vorschau laufen soll. '.repeat(8),
  '',
  '- Punkt eins',
  '- Punkt zwei',
  '',
  '```ts',
  'const x = 1',
  '```',
  '',
  '| Pfad | Inhalt |',
  '| --- | --- |',
  `| Quelle | \`${'langer-pfad/'.repeat(55)}\` |`,
  ''
].join('\n')

nordlicht(({ openProject }) => {
  test.describe('Projektdateien lesen und ändern › Datei ansehen', () => {
    const { make } = ausgangslage()

    test('README und Code stehen in der Vorschau, neue Dateien erscheinen von selbst, kopiert wird ohne Zeilennummern', async () => {
      const live = `docs/${liveFilename}`
      await test.step('Umgebung Nordlicht öffnen, Reiter „Dateien“', async () => {
        await openProject()
        await showFiles()
        await expect(fileRow('README.md')).toBeVisible()
      })

      await test.step('Ordner docs aufklappen', async () => {
        await fileRow('docs').click()
        await expect(fileRow('Konzept.md')).toBeVisible()
      })

      await test.step(`${liveFilename} entsteht von außen in docs`, async () => {
        await make(live, '# Eine neue Datei im Beispielprojekt\n')
        await expect(fileRow(liveFilename)).toBeVisible()
      })

      await test.step(`${liveFilename} wird von außen gelöscht`, async () => {
        await rm(inProject(live))
        await expect(fileRow(liveFilename)).toBeHidden()
      })

      await test.step('README.md öffnen', async () => {
        await fileRow('README.md').click()
        await expect(byRole('heading', 'Nordlicht', preview())).toBeVisible()
      })

      await test.step('„Quelltext“', async () => {
        await byRole('button', 'Quelltext').click()
        await expect(preview()).toContainText('# Nordlicht')
      })

      await test.step('Esc führt zurück ins Raster', async () => {
        await keys(Key.Escape)
        await expectGrid()
      })

      await test.step('src/navigation.ts öffnen', async () => {
        await fileRow('src').click()
        await fileRow('navigation.ts').click()
        // Die Datei kommt in die Detailansicht, an die Stelle von README.md.
        await closeOtherFields()
        await expect(byRole('textbox', 'Text der Datei')).toHaveValue('export const views = ["Start", "Projekt"]\n')
      })

      await test.step('Ganze Vorschau kopieren: in der Zwischenablage ohne Zeilennummer', async () => {
        expect((await copyWholePreview()).trim()).toBe('export const views = ["Start", "Projekt"]')
      })
    })

    test('Breites Markdown füllt die Vorschau auch im schmalen Fenster, lange Tabellenzellen brechen um', async () => {
      await test.step('Umgebung Nordlicht öffnen, breit.md mit Front Matter öffnen', async () => {
        await make('breit.md', wide)
        await openProject()
        await showFiles()
        await fileRow('breit.md').click()
        await expect(byRole('heading', 'Überschrift', preview())).toBeVisible()
      })

      await test.step('Das Front Matter steht nicht als Fließtext da', async () => {
        await expect(preview()).not.toContainText('titel: Breite\n# ')
      })

      await test.step('Artikel und Blöcke nutzen die ganze Breite', async () => {
        await expect.poll(markdownWidths).toMatchObject({ fills: true, narrower: [] })
      })

      await test.step('Fenster schmal machen: weiter die ganze Breite', async () => {
        await host.viewport.set(650, 760)
        await expect
          .poll(async () => {
            const { fills, narrower, inner } = await markdownWidths()
            return { fills, narrower, narrow: inner < 600 }
          })
          .toEqual({ fills: true, narrower: [], narrow: true })
      })

      await test.step('Die lange Zelle bricht um, nichts rollt waagerecht', async () => {
        await expect.poll(tableOverflows).toBe(false)
      })
    })
  })
})
