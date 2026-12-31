// Job 01 „Projekt aufnehmen“, Use Case 8 (job.md). Die Ordnerwahl ersetzt der Treiber (`withDialogs`). Die Vorlage kommt
// aus dem Ordner der App; niemand startet das Kit.
import { appendFile, readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { byRole, clickClosingWindow, expect, test } from '../../support/harness.mjs'
import { environmentReady, pick, switchToNewWindow, withDialogs } from '../../support/shared.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { folder, kitTemplate, useKitTemplate, useStartState } from './ausgangslage.mjs'

const name = 'Westlicht'
const setupDialog = () => byRole('dialog', 'Projekt einrichten')
const kit = () => byRole('region', 'Projekt-Kit', setupDialog())
const diff = (title) => byRole('alertdialog', title)
const file = () => join(folder(name), '.minimap', 'kit.mjs')

nordlicht(({ start, startPage }) => {
  test.describe('Projekt aufnehmen › Projekt-Kit einrichten', () => {
    useStartState({ folders: [name], setupOffer: true })
    useKitTemplate()

    test('Das Projekt-Kit entsteht erst nach dem Diff, eine Änderung von Hand steht als Wort da', async () => {
      await test.step(`„Ordner öffnen“, den leeren Ordner ${name} wählen`, async () => {
        await startPage()
        await withDialogs(async ({ choose }) => {
          await pick(choose, folder(name))
          await clickClosingWindow(byRole('button', /^Ordner öffnen/))
          await switchToNewWindow([start.window], environmentReady)
        })
        await expect(kit()).toContainText('nicht eingerichtet')
      })

      await test.step('„Einrichten …“ zeigt den Diff, im Ordner liegt noch nichts', async () => {
        await byRole('button', 'Einrichten …', kit()).click()
        await expect(diff('„.minimap/kit.mjs“ anlegen?')).toContainText('// Minimap Projekt-Kit')
        expect(await readdir(folder(name))).toEqual([])
      })

      await test.step('„Einrichten“ schreibt die Vorlage der App, sonst nichts', async () => {
        await byRole('button', 'Einrichten', diff('„.minimap/kit.mjs“ anlegen?')).click()
        await expect(kit()).toContainText('aktuell · Fassung 1')
        expect((await readFile(file(), 'utf8')) === (await readFile(kitTemplate, 'utf8'))).toBe(true)
        expect((await readdir(folder(name), { recursive: true })).toSorted()).toEqual([
          '.minimap',
          join('.minimap', 'kit.mjs')
        ])
      })

      await test.step('Von Hand geändert, der Dialog neu geöffnet: abweichend', async () => {
        await appendFile(file(), '// von Hand\n')
        await byRole('button', /^Abbrechen/, setupDialog()).click()
        await expect(setupDialog()).toBeHidden()
        await byRole('button', 'Projekt einrichten …').click()
        await expect(kit()).toContainText('abweichend · von Hand geändert')
      })

      await test.step('„Entfernen …“ und im Diff „Entfernen“: Die Datei ist fort', async () => {
        await byRole('button', 'Entfernen …', kit()).click()
        await byRole('button', 'Entfernen', diff('„.minimap/kit.mjs“ entfernen?')).click()
        await expect(kit()).toContainText('nicht eingerichtet')
        expect(await readdir(join(folder(name), '.minimap'))).toEqual([])
      })
    })
  })
})
