// Job 07 „Backlog steuern“, Use Case 14. Git legt Testordner und Zuordnung an,
// die PR-Datei und die lokale Auswahl schreibt Minimap selbst.
import { byRole, expect, find, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import {
  openBacklog,
  useStartState,
  usePackageRepo,
  packageDraft,
  markedPackageTickets,
  autopilotRuns
} from './ausgangslage.mjs'

nordlicht(({ openProject, startPage }) => {
  test.describe('Backlog steuern › Ein Inkrement planen', () => {
    useStartState()
    usePackageRepo(startPage)
    // 1. Im Backlog ein Paket beginnen → Name und offene Tickets sind verfügbar.
    // 2. Alpha als Paket „Lieferung“ speichern → unveröffentlichter Draft in derselben Arbeitskopie.
    // 3. Das Paket vormerken → beide offenen Tickets stehen in der lokalen Auswahl.
    // 4. Drei abwählen → nur Zwei bleibt für den ausgeschalteten Autopiloten vorgemerkt.
    test('Das Arbeitspaket erhält einen lokalen Draft und merkt nur die gewählten Tickets vor', async () => {
      test.setTimeout(120000)
      await test.step('Paket im Backlog beginnen', async () => {
        await openProject()
        await openBacklog()
        await byRole('button', 'Arbeitspaket').click()
        await expect(byRole('textbox', 'Name des Arbeitspakets')).toBeVisible()
      })
      await test.step('Alpha im eigenen Worktree speichern', async () => {
        await byRole('textbox', 'Name des Arbeitspakets').fill('Lieferung')
        await byRole('checkbox', 'Alpha').check()
        await byRole('button', 'Arbeitspaket erstellen').click()
        await expect(byRole('button', 'PR öffnen · Lieferung')).toBeVisible({ timeout: 30000 })
        const draft = await packageDraft()
        expect(draft).toContain('github: null')
        expect(draft).toContain('.scratch/alpha/issues/02-zwei.md')
        expect(draft).toContain('.scratch/alpha/issues/03-drei.md')
        expect(draft).not.toContain('01-eins.md')
      })
      await test.step('Beide Tickets für den Autopiloten vormerken', async () => {
        await byRole('checkbox', 'Autopilot · Lieferung').check()
        await expect
          .poll(markedPackageTickets)
          .toEqual(['.scratch/alpha/issues/02-zwei.md', '.scratch/alpha/issues/03-drei.md'])
      })
      await test.step('Drei abwählen und die gespeicherte Auswahl prüfen', async () => {
        await find('summary=Tickets auswählen').click()
        await byRole('checkbox', 'Drei').uncheck()
        await expect.poll(markedPackageTickets).toEqual(['.scratch/alpha/issues/02-zwei.md'])
        expect(await autopilotRuns()).toEqual([])
      })
    })
  })
})
