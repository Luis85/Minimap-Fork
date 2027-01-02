// Job 18 „Vom Handy aus weiterarbeiten“, Use Case 12 (job.md, remote-control/530 bis 532). Echt sind Server, Kopplung,
// Handyseite, Akte und Tickets auf der Platte. git antwortet aus einer Aufzeichnung, GitHub gar nicht.
import { byRole, expect, inPage, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import {
  allowControl,
  allowStarts,
  environment,
  exportTicket,
  pairPhone,
  pullRecord,
  shareComputer,
  useBigPullRequest,
  useStartState,
  writeExportTicket
} from './ausgangslage.mjs'

/** Die Seite sieht von selbst nach, alle 15 Sekunden. */
const nextLook = { timeout: 40_000 }

nordlicht(({ restartAndOpenProject }) => {
  test.describe('Vom Handy aus weiterarbeiten › Sehen, wie weit ein Pull Request ist, ohne GitHub', () => {
    useStartState()
    useBigPullRequest({ count: 70, built: 24 })

    // 1. Nordlicht mit einem Pull Request öffnen, der 70 Tickets hat; GitHub antwortet nicht. Handy koppeln.
    // 2. Backlog → „CSV-Export“ → Details, Fortschritt „24 von 70 gebaut“, Beschreibung in dieser Folge.
    // 3. Aufklappen → 70 Tickets, offene zuerst; eines antippen → sein Text; „Zurück“ → dieselbe Liste, weiter offen.
    // 4. Ein Agent erledigt Ticket 25 in der Datei → „25 von 70 gebaut“, ohne Neuladen.
    // 5. Ticket 70 lösen → „25 von 69“, in der Akte fehlt es; am Rechner steht dieselbe Zahl.
    test('Der Fortschritt kommt vom Rechner, führt zu jedem Ticket und folgt den Dateien', async () => {
      test.setTimeout(180_000)
      const phone = await test.step('Nordlicht öffnen und das Handy koppeln', async () => {
        await restartAndOpenProject(environment)
        const paired = await pairPhone(await shareComputer())
        await allowControl()
        await allowStarts()
        return paired
      })
      const { page } = phone
      const progress = page.locator('[data-slot=progress]').last()

      await test.step('Den Pull Request öffnen: Alles steht da, obwohl GitHub nicht antwortet', async () => {
        await page
          .getByRole('navigation')
          .getByRole('button', { name: /^Backlog/ })
          .click()
        await page
          .getByRole('button', { name: /CSV-Export/ })
          .first()
          .click()
        await expect(progress.getByText('24 von 70 gebaut')).toBeVisible()
        await expect(page.getByText('Listen lassen sich als CSV speichern.')).toBeVisible()
        const heights = await Promise.all(
          [page.locator('[data-slot=details]'), progress, page.getByText('Listen lassen sich als CSV speichern.')].map(
            async (part) => (await part.boundingBox())?.y ?? NaN
          )
        )
        expect(heights).toEqual(heights.toSorted((a, b) => a - b))
      })

      const rows = progress.getByRole('listitem')
      await test.step('Aufklappen, ein Ticket lesen und an dieselbe Stelle zurück', async () => {
        await byRole('button', /24 von 70 gebaut/, progress).click()
        await expect(rows).toHaveCount(70)
        await expect(rows.first()).toContainText('Schritt 25')
        await rows.filter({ hasText: 'Schritt 60' }).getByRole('button').first().click()
        await expect(page.getByText('Was zu tun ist.')).toBeVisible()
        await byRole('button', 'Zurück', page).click()
        await expect(rows).toHaveCount(70)
        await expect(rows.filter({ hasText: 'Schritt 60' })).toBeInViewport()
      })

      await test.step('Ein Agent erledigt ein Ticket: Die Zahl folgt der Datei von selbst', async () => {
        await writeExportTicket(25, 'resolved')
        await expect(progress.getByText('25 von 70 gebaut')).toBeVisible(nextLook)
      })

      await test.step('Ein Ticket lösen: Es fehlt in der Akte, und der Rechner nennt dieselbe Zahl', async () => {
        await byRole('button', 'Tickets ändern', progress).click()
        const sheet = page.getByRole('dialog')
        await sheet.getByRole('button', { name: /Schritt 70/ }).click()
        await expect.poll(async () => (await pullRecord()).includes(exportTicket(70))).toBe(false)
        await page.keyboard.press('Escape')
        await expect(progress.getByText('25 von 69 gebaut')).toBeVisible(nextLook)
        const own = await inPage(() => window.minimap.pullRequests.tickets({ id: 'pr-export' }))
        expect(own).toMatchObject({ value: { progress: { built: 25, total: 69 } } })
        expect(phone.errors(), 'Fehler auf der Konsole der Handyseite').toEqual([])
      })
    })
  })
})
