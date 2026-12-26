// Job 18 „Vom Handy aus weiterarbeiten“, Use Case 1 (job.md): koppeln, das Recht bekommen, eine Session starten und den
// Zugang wieder verlieren. Die gebaute Handyseite spricht mit dem echten Server der App (remote-control/03, /10); der
// Chat ist ein Ersatz (`MINIMAP_E2E_KONTEN=1`). Jede einzelne Ablehnung des Servers prüfen
// tests/unit/main/adapters/remote-control/ und tests/unit/main/remote-control/.
import { readdir } from 'node:fs/promises'
import { sessionTitles } from '../../fixtures/fixtures.mjs'
import { byRole, expect, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import {
  allowStarts,
  environment,
  pairings,
  pairPhone,
  panel,
  shareComputer,
  togglePanel,
  useStartState
} from './ausgangslage.mjs'

const order = 'Prüfe die Navigation.'
const answer = 'Antwort aus claude'
const more = 'Und die Suche.'

/**
 * Schreibt in jedem Bild mit, was unter der eigenen Nachricht `text` steht, wo sie beginnt und wo das schon Fertige
 * steht, bis ihre Antwort kommt.
 * @param {import('@playwright/test').Page} page
 * @param {string} text
 */
const watchSending = (page, text) =>
  page.evaluate((wanted) => {
    /** @type {{ lines: number, height: number | undefined, top: number, done: string }[]} */
    const seen = []
    const look = () => {
      const messages = [...document.querySelectorAll('.history .message')]
      const own = messages.findLast((item) => item.querySelector('.text')?.textContent === wanted)
      if (own && own !== messages.at(-1)) return
      const lines = document.querySelectorAll('.history .activity')
      if (own)
        seen.push({
          lines: lines.length,
          height: lines[0]?.getBoundingClientRect().height,
          top: own.getBoundingClientRect().top,
          done: messages
            .slice(0, -1)
            .map((item) => item.querySelector('.text')?.getBoundingClientRect())
            .map((rect) => rect && `${Math.round(rect.top)} ${Math.round(rect.width)} × ${Math.round(rect.height)}`)
            .join(' | ')
        })
      requestAnimationFrame(look)
    }
    look()
    Object.assign(window, { sendingSeen: seen })
  }, text)

nordlicht(({ restartAndOpenProject }) => {
  test.describe('Vom Handy aus weiterarbeiten › Eine Session vom Handy starten', () => {
    useStartState()

    // 1. Umgebung öffnen, „Remote Control aktivieren“ → Adresse und Zugangscode im Bedienfeld.
    // 2. Adresse auf dem Handy öffnen, Code eingeben → der Reiter „Chats“ mit den laufenden Sessions; am Rechner steht das Gerät.
    // 3. Ohne Recht → unter den Chats kein Eingabefeld und kein „Senden“.
    // 4. „Sessions starten erlauben“ am Rechner → das Eingabefeld unter den Chats, ohne Neuladen.
    // 5. Auftrag, „Senden“ → die Antwort auf dem Handy.
    //    Noch eine Nachricht → vom Senden bis zur Antwort eine Statuszeile an festem Platz, und nichts Fertiges
    //    bewegt sich (remote-control/217, 218).
    // 6. Session am Rechner öffnen → derselbe Auftrag und dieselbe Antwort; die Handyseite meldete keinen Fehler.
    // 7. „Entfernen“ am Rechner → das Handy fragt nach dem Code, die Antwort ist fort, keine Kopplung auf der Platte.
    test('Die Session vom Handy antwortet dort und steht am Rechner; ohne Kopplung zeigt das Handy nichts mehr', async () => {
      const share = await test.step('„Remote Control aktivieren“: Adresse und Zugangscode stehen da', async () => {
        await restartAndOpenProject(environment)
        const shown = await shareComputer()
        expect(shown.code).not.toBe('')
        return shown
      })

      const phone = await test.step('Adresse auf dem Handy öffnen, Code eingeben: die laufenden Sessions', async () => {
        const paired = await pairPhone(share)
        await expect(byRole('heading', 'Chats', paired.page)).toBeVisible()
        await expect(byRole('button', new RegExp(sessionTitles.review), paired.page)).toBeVisible()
        await expect(panel()).toContainText('Gekoppelte Geräte')
        return paired
      })

      await test.step('Ohne Recht: kein Eingabefeld unter den Chats', async () => {
        await expect(byRole('textbox', 'Auftrag', phone.page)).not.toBeAttached()
        await expect(byRole('button', 'Senden', phone.page)).not.toBeAttached()
      })

      await test.step('„Sessions starten erlauben“ am Rechner: das Eingabefeld erscheint auf dem Handy von selbst', async () => {
        await allowStarts()
        await expect(byRole('textbox', 'Auftrag', phone.page)).toBeVisible()
      })

      await test.step('Auftrag, „Senden“: die Antwort steht auf dem Handy', async () => {
        await byRole('textbox', 'Auftrag', phone.page).fill(order)
        await byRole('button', 'Senden', phone.page).click()
        // Dieselbe Antwort steht noch einmal in der Ansage für Bildschirmleser.
        await expect(phone.page.getByText(answer).first()).toBeVisible()
      })

      await test.step('Noch eine Nachricht: Bis zur Antwort steht immer eine Statuszeile da, und nichts springt', async () => {
        await watchSending(phone.page, more)
        await byRole('textbox', 'Nachricht', phone.page).fill(more)
        await phone.page.getByRole('button', { name: 'Senden', exact: true }).click()
        await expect(phone.page.locator('.history .message:not(.own)')).toHaveCount(2)
        const seen = await phone.page.evaluate(() => Reflect.get(window, 'sendingSeen'))
        expect(seen.length).toBeGreaterThan(0)
        expect(new Set(seen.map(({ lines, height }) => `${lines} × ${height}`))).toEqual(new Set(['1 × 44']))
        expect(new Set(seen.map(({ done }) => done)).size, 'Lagen der fertigen Nachrichten').toBe(1)
        const tops = seen.map(({ top }) => top)
        expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(1)
      })

      await test.step('Dieselbe Session steht am Rechner ohne Neuladen und zeigt dieselbe Antwort', async () => {
        await togglePanel()
        await byRole('button', `Session öffnen: ${order}`).click()
        await expect(byRole('article', 'Du').first()).toContainText(order)
        await expect(byRole('article', 'Claude Code').first()).toContainText(answer)
        expect(phone.errors(), 'Fehler auf der Konsole der Handyseite').toEqual([])
      })

      await test.step('„Entfernen“ am Rechner: das Handy fragt nach dem Code und zeigt keinen Verlauf mehr', async () => {
        await togglePanel()
        await byRole('button', 'Entfernen', panel()).click()
        await expect(phone.page.getByLabel('Zugangscode')).toBeVisible()
        await expect(phone.page.getByText(answer)).not.toBeAttached()
        expect(await readdir(pairings)).toEqual(['local.pem'])
        // Gewollt: Der Server lehnt den entfernten Zugang ab, und Chromium schreibt jede Ablehnung auf die Konsole.
        expect(phone.errors().filter((text) => !text.includes('401 (Unauthorized)'))).toEqual([])
      })
    })
  })
})
