// Job 07 „Backlog steuern“, Use Case 7 (job.md).
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Key, byRole, expect, find, keys, test } from '../../support/harness.mjs'
import { host } from '../../support/driver.mjs'
import { expectWindows, showStartPage, startTitle } from '../../support/shared.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import {
  useStartState,
  backlog,
  column,
  featureRow,
  featuresDir,
  fileMatches,
  localConfig,
  openBacklog,
  openBoard
} from './ausgangslage.mjs'

/** Der Abschnitt „Workflow › Board“ der Seite Einstellungen (app-rahmen/90), eine Region mit dem Namen seines Titels. */
const section = () => byRole('region', 'Workflow / Board')

nordlicht(({ openProject, start }) => {
  test.describe('Backlog steuern › Workflow einrichten', () => {
    useStartState()

    test('Tickets aus dem eigenen Basisordner stehen in der umbenannten Spalte, auch nach dem Wiederöffnen', async () => {
      await test.step('Umgebung Nordlicht öffnen, im Feature Backlog „Workflow konfigurieren“', async () => {
        await mkdir(join(featuresDir, 'gamma', 'issues'), { recursive: true })
        await writeFile(join(featuresDir, 'gamma', 'issues', '01-g.md'), '# 01: G\n\n**Status:** claimed\n')
        await openProject()
        await openBacklog()
        await find('button*=Workflow konfigurieren', backlog()).click()
        await expect(section()).toBeVisible()
      })

      await test.step('Basisordner docs/features eingeben, mit Enter übernehmen', async () => {
        await byRole('textbox', 'Pfad im Ordner', section()).fill('docs/features')
        await keys(Key.Enter)
        await expect(section()).toContainText('Ordner gefunden.')
      })

      await test.step('Spalte 4 in „Umsetzen“ umbenennen', async () => {
        await byRole('textbox', 'Name der Spalte 4', section()).fill('Umsetzen')
        await expect(byRole('textbox', 'Name der Spalte 4', section())).toHaveValue('Umsetzen')
      })

      await test.step('Ohne Speichern: Die Konfiguration liegt kurz danach im Profil', async () => {
        await fileMatches(localConfig, (text) => text.includes('docs/features') && text.includes('Umsetzen'))
      })

      await test.step('Zurück ins Feature Backlog', async () => {
        // Die Seite Einstellungen zeigt in der Seitenleiste die Gliederung; erst der Bereich im Ribbon verlässt sie.
        await byRole('button', /^Feature Backlog/, byRole('navigation', 'Bereiche')).click()
        await expect(section()).not.toBeAttached()
        await openBacklog()
        await expect(featureRow('Gamma')).toBeVisible()
      })

      await test.step('Feature Gamma öffnen', async () => {
        await featureRow('Gamma').click()
        await expect(column('Umsetzen', 'Gamma')).toContainText('G')
      })

      await test.step('Fenster schließen, Nordlicht wieder öffnen', async () => {
        // Erst die Startseite, dann das Fenster der Umgebung schließen: Der Treiber braucht ein offenes Fenster.
        start.window = await showStartPage()
        await host.window.closeAllExcept(startTitle)
        await expectWindows(startTitle)
        await openProject()
        await openBoard('Gamma')
        await expect(column('Umsetzen', 'Gamma')).toContainText('G')
      })

      await test.step('Die Konfiguration liegt im Profil', async () => {
        const config = await readFile(localConfig, 'utf8')
        expect(config).toContain('docs/features')
      })
    })
  })
})
