// Job 07 „Backlog steuern“, Use Case 15 (job.md): das erste Release des Ordners über „Neues Release …“.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { byRole, expect, find, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { backlog, openBacklog, scratch, useStartState } from './ausgangslage.mjs'

const dialog = () => byRole('dialog', 'Neues Release')

nordlicht(({ openProject }) => {
  test.describe('Backlog steuern › Release anlegen', () => {
    useStartState()

    test('Das neue Release steht als Bahn da, und seine Datei liegt unter releases/plan', async () => {
      await test.step('Umgebung Nordlicht öffnen, im Feature Backlog zu „Releases“ wechseln', async () => {
        await openProject()
        await openBacklog()
        await byRole('button', 'Releases', backlog()).click()
        await expect(byRole('button', 'Neues Release …', backlog())).toBeVisible()
      })

      await test.step('„Neues Release …“ mit Version, Name und Zieldatum ausfüllen', async () => {
        await byRole('button', 'Neues Release …', backlog()).click()
        await find('input[type="text"]', dialog()).first().fill('0.1.0')
        await find('input[type="text"]', dialog()).nth(1).fill('Anfang')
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
        const lane = byRole('region', '0.1.0 Anfang', backlog())
        await expect(lane).toContainText('geplant')
        await expect(lane).toContainText('15. Januar 2027')
      })

      await test.step('Die Datei liegt im Ordner', async () => {
        await expect
          .poll(() => readFile(join(scratch, 'releases', 'plan', '0.1.0.md'), 'utf8').catch(() => ''))
          .toMatch(/version: "0\.1\.0"[\s\S]*name: "Anfang"[\s\S]*status: "planned"/)
      })
    })
  })
})
