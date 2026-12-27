// Job 07 „Backlog steuern“, Use Case 1 (job.md).
import { cp, mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { byRole, expect, find, innerText, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { readmeShot } from '../../support/shared.mjs'
import {
  useStartState,
  backToBacklog,
  board,
  cardTitle,
  column,
  details,
  featureRow,
  openBacklog,
  openBoard,
  readSettings,
  scratch,
  sidebarFeature,
  ticket
} from './ausgangslage.mjs'

const picture = resolve(
  import.meta.dirname,
  '../../../../fixtures/workflow-board/ticketbilder/hauptordner/ausleihe/issues/assets/01-anzeige-1.png'
)
const openOnly = (feature) => byRole('checkbox', 'Nur offene', board(feature))

nordlicht(({ openProject }) => {
  test.describe('Backlog steuern › Backlog überblicken', () => {
    useStartState()

    test('Die Tickets aus .scratch stehen in ihren Spalten, und „Nur offene“ und die Liste gelten in jedem Board', async () => {
      await test.step('Umgebung Nordlicht öffnen, „Feature Backlog“ wählen', async () => {
        await openProject()
        await openBacklog()
        await expect(featureRow('Alpha')).toContainText(/2 offen[\s\S]*1 blockiert[\s\S]*1 geschlossen/, innerText)
        // Die Seitenleiste listet das Feature mit der Zahl seiner Tickets; offen ist noch keins.
        await expect(sidebarFeature('Alpha')).toHaveAccessibleName('Alpha, 3 Tickets')
        await expect(sidebarFeature('Alpha')).not.toHaveAttribute('aria-current')
        await readmeShot('workflow-features')
      })

      await test.step('Feature Alpha öffnen', async () => {
        await featureRow('Alpha').click()
        await expect(cardTitle('Zwei')).toBeVisible()
        // Ohne `stage` steht ein Ticket in der Spalte seines Status.
        await expect(column('Bereit')).toContainText('Zwei')
      })

      await test.step('„Nur offene“ einschalten', async () => {
        await openOnly('Alpha').check()
        await expect(board('Alpha')).toContainText('2 von 3 Tickets · 1 geschlossen ausgeblendet', innerText)
      })

      await test.step('Feature Gamma von außen anlegen, zurück ins Feature Backlog', async () => {
        await mkdir(join(scratch, 'gamma', 'issues'), { recursive: true })
        await writeFile(join(scratch, 'gamma', 'spec.md'), '---\ndescription: "Zweites Feature."\n---\n# Gamma\n')
        // Ohne Tickets zeigt ein Board keine Filter: Gamma bekommt eins.
        await writeFile(join(scratch, 'gamma', 'issues', '01-g.md'), '# 01: G\n\n**Status:** ready-for-agent\n')
        await backToBacklog().click()
        await expect(featureRow('Gamma')).toBeVisible()
      })

      await test.step('Feature Gamma öffnen', async () => {
        await featureRow('Gamma').click()
        await expect(openOnly('Gamma')).toBeChecked()
      })

      await test.step('Ansicht „Liste“ wählen', async () => {
        await byRole('button', 'Liste', board('Gamma')).click()
        await expect(byRole('table', 'Tickets als Liste', board('Gamma'))).toBeVisible()
      })

      await test.step('Alpha in der Seitenleiste öffnen', async () => {
        await sidebarFeature('Alpha').click()
        await expect(sidebarFeature('Alpha')).toHaveAttribute('aria-current', 'true')
        await expect(sidebarFeature('Gamma')).not.toHaveAttribute('aria-current')
        // Kopfzeile und die zwei offenen Tickets, in der Reihenfolge der Spalten.
        await expect(byRole('table', 'Tickets als Liste', board('Alpha')).getByRole('row')).toHaveText([
          /Nr\./,
          /#03\s*Drei/,
          /#02\s*Zwei/
        ])
      })

      await test.step('Die Wahl steht in den Einstellungen auf der Platte', async () => {
        await expect
          .poll(async () => {
            const { workflowOpenOnly, workflowLayout } = await readSettings()
            return { workflowOpenOnly, workflowLayout }
          })
          .toEqual({ workflowOpenOnly: true, workflowLayout: 'list' })
      })
    })

    test('Ein Ticket zeigt sein Bild; führt der Verweis aus dem Ordner, steht dort, warum es fehlt', async () => {
      await test.step('Ticket #02 mit einem Bild neben sich und einem außerhalb des Projekts', async () => {
        await mkdir(join(scratch, 'alpha', 'issues', 'assets'), { recursive: true })
        await cp(picture, join(scratch, 'alpha', 'issues', 'assets', 'zwei.png'))
        const images = '![Anzeige](assets/zwei.png)\n\n![Fremd](../../../../fremd.png)'
        await writeFile(
          ticket('02-zwei.md'),
          `# 02: Zwei\n\n**Status:** ready-for-agent\n\n## Was passiert\n\n${images}\n`
        )
      })

      await test.step('Umgebung Nordlicht öffnen, Board Alpha, „Zwei“', async () => {
        await openProject()
        await openBoard()
        await cardTitle('Zwei').click()
        await expect(byRole('heading', '#02 Zwei', details())).toBeVisible()
      })

      await test.step('Das Bild ist geladen, das fremde nicht', async () => {
        await expect
          .poll(() => find('img[alt="Anzeige"]', details()).evaluate((image) => image.naturalWidth))
          .toBeGreaterThan(0)
        await expect(find('img[alt="Fremd"]', details())).not.toBeAttached()
        await expect(details()).toContainText('Dieses Bild kann Minimap nicht anzeigen.')
      })
    })
  })
})
