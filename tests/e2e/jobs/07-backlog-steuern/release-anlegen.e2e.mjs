// Job 07 „Backlog steuern“, Use Case 15 (job.md): das erste Release des Ordners über „Neues Release …“,
// darin ein Feature aus dem Backlog.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { byRole, expect, find, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { backlog, openBacklog, scratch, useStartState } from './ausgangslage.mjs'

const dialog = () => byRole('dialog', 'Neues Release')
const lane = () => byRole('region', '0.1.0 Anfang', backlog())
const releaseText = () => readFile(join(scratch, 'releases', 'plan', '0.1.0.md'), 'utf8').catch(() => '')

nordlicht(({ openProject }) => {
  test.describe('Backlog steuern › Release anlegen', () => {
    useStartState()

    test('Das neue Release steht als Bahn da, nimmt ein Feature auf, und beides liegt unter releases/plan', async () => {
      await test.step('Umgebung Nordlicht öffnen, im Feature Backlog zu „Releases“ wechseln', async () => {
        await openProject()
        await openBacklog()
        await byRole('button', 'Releases', backlog()).click()
        await expect(byRole('button', 'Neues Release …', backlog())).toBeVisible()
      })

      await test.step('„Neues Release …“ mit Version, Name und Zieldatum ausfüllen', async () => {
        await byRole('button', 'Neues Release …', backlog()).click()
        await byRole('textbox', 'Version', dialog()).fill('0.1.0')
        await byRole('textbox', 'Name optional', dialog()).fill('Anfang')
        await find('input[type="date"]', dialog()).fill('2027-01-15')
        await expect(dialog()).toContainText('.scratch/releases/plan/0.1.0.md')
      })

      await test.step('Den Diff der neuen Datei ansehen', async () => {
        await find('button*=Release anlegen …', dialog()).click()
        await expect(dialog()).toContainText('planned_release_date: "2027-01-15"')
      })

      await test.step('„Release anlegen“: Die Bahn erscheint', async () => {
        await find('button*=Release anlegen', dialog()).click()
        await expect(dialog()).not.toBeAttached()
        await expect(lane()).toContainText('geplant')
        await expect(lane()).toContainText('15. Januar 2027')
      })

      await test.step('Die Datei liegt im Ordner', async () => {
        await expect.poll(releaseText).toMatch(/version: "0\.1\.0"[\s\S]*name: "Anfang"[\s\S]*status: "planned"/)
      })

      await test.step('Alpha im Backlog über das Menü ⋯ einplanen; geschrieben ist noch nichts', async () => {
        await byRole('button', 'Aktionen für Alpha', backlog()).click()
        await byRole('menuitem', 'Einplanen in 0.1.0').click()
        await expect(lane()).toContainText('ungespeichert')
        await expect(backlog()).toContainText('1 Änderung')
        expect(await releaseText()).not.toContain('alpha')
      })

      await test.step('„Speichern …“ zeigt den Diff, „Speichern“ schreibt ihn', async () => {
        const save = () => byRole('dialog', 'Änderungen speichern')
        await byRole('button', 'Speichern …', backlog()).click()
        await expect(save()).toContainText('- feature: "alpha"')
        await find('button*=Speichern', save()).click()
        await expect(save()).not.toBeAttached()
        await expect.poll(releaseText).toMatch(/scope:\s+- feature: "alpha"/)
      })

      await test.step('Die Bahn zeigt den Fortschritt als Wort', async () => {
        await expect(lane()).toContainText('1 von 3 Tickets erledigt')
        await expect(lane()).not.toContainText('ungespeichert')
        await expect(byRole('button', 'Speichern …', backlog())).not.toBeAttached()
      })
    })
  })
})
