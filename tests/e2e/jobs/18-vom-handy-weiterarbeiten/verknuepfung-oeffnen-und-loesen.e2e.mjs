// Job 18 „Vom Handy aus weiterarbeiten“, Use Case 8 (job.md, remote-control/238): Der Agent hat seinen Chat mit einem Ticket
// verknüpft, das Handy zeigt, öffnet und löst die Verknüpfung. Wie der Agent verknüpft, was er nicht darf und die anderen
// Ziele prüfen tests/unit/main/remote-control/chat-links.test.ts und tests/unit/main/ipc/routes/link-places.test.ts.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { byRole, e2eRoot, expect, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { project } from '../../support/shared.mjs'
import { allowControl, useStartState } from './ausgangslage.mjs'
import { changeWhileClosed, chatWithAgent } from './seite-im-chat.mjs'

const area = join(project, '.scratch', 'fahrplan')
const file = join(area, 'issues', '01-anzeige.md')
const marks = join(e2eRoot, 'profile', 'chat-links.json')
const ticket = 'fahrplan/01'
const text = '# 01: Anzeige prüfen\n\nAbfahrten in Echtzeit.\n'

nordlicht(({ restartAndOpenProject }) => {
  test.describe('Vom Handy aus weiterarbeiten › Eine Verknüpfung öffnen und lösen', () => {
    useStartState()
    test.afterEach(async () => {
      await rm(area, { recursive: true, force: true })
      await rm(marks, { force: true })
    })

    // 1. Umgebung öffnen, freigeben, Handy koppeln, Auftrag vom Handy → die Antwort; das Handy darf auch steuern.
    // 2. Der Agent verknüpft den Chat mit einem Ticket; „Mehr zum Chat“ → das Ticket, „Vom Agenten“, auch bei 320 px ohne Querrollen.
    // 3. Antippen → solange der Rechner sich Zeit lässt, worauf die Ansicht wartet; dann der Text des Tickets, ohne dass
    //    etwas verrutscht; „Zurück“ → das Blatt.
    // 4. „Lösen“ → der Abschnitt ist fort, das Ticket am Rechner nennt den Chat nicht mehr.
    test('„Mehr zum Chat“ zeigt, was der Agent verknüpfte, öffnet es und löst es am Rechner', async () => {
      test.setTimeout(120_000)
      const { page, port } = await test.step('Freigeben, koppeln, Auftrag vom Handy: die Antwort', async () => {
        await mkdir(join(area, 'issues'), { recursive: true })
        await writeFile(file, text)
        const chat = await chatWithAgent(restartAndOpenProject)
        await allowControl()
        return chat
      })
      const links = byRole('region', 'Verknüpft mit', page)

      await test.step('Der Agent verknüpft das Ticket: Es steht in „Mehr zum Chat“, bei 390 und 320 px', async () => {
        await changeWhileClosed(restartAndOpenProject, port, async (session) => {
          await writeFile(file, `---\nsessions: ["${session}"]\n---\n\n${text}`)
          await writeFile(
            marks,
            JSON.stringify({ [session]: [{ kind: 'ticket', id: ticket, title: 'Anzeige prüfen' }] })
          )
        })
        await expect(byRole('textbox', 'Nachricht', page)).toBeEnabled({ timeout: 30_000 })
        await page.getByRole('button', { name: /^Mehr zum Chat/ }).click()
        await expect(links.getByText('Vom Agenten')).toBeVisible()
        for (const width of [390, 320]) {
          await page.setViewportSize({ width, height: 844 })
          await expect(byRole('button', `Verknüpfung mit Ticket ${ticket} lösen`, links)).toBeInViewport({ ratio: 1 })
          expect(await links.evaluate((box) => box.scrollWidth - box.clientWidth)).toBe(0)
        }
      })

      await test.step('Antippen: der Text des Tickets; „Zurück“: das Blatt', async () => {
        const back = byRole('button', 'Zurück', page)
        // Der Rechner lässt sich Zeit: Die Ansicht sagt, worauf sie wartet, und beim Eintreffen verrutscht nichts.
        /** @type {() => void} */
        let answer = () => {}
        const held = new Promise((done) => (answer = () => done(undefined)))
        await page.route('**/linked/**', async (route) => {
          await held
          await route.continue()
        })
        await links.getByRole('button', { name: /^Ticket fahrplan/ }).click()
        await expect(page.getByText('Dokument kommt vom Rechner')).toBeVisible()
        await expect(page.getByText('Der Rechner braucht länger.')).toBeVisible()
        const before = await back.boundingBox()
        answer()
        await expect(page.getByText('Abfahrten in Echtzeit.')).toBeVisible()
        await expect(page.getByText('Der Rechner braucht länger.')).toBeHidden()
        expect(await back.boundingBox()).toEqual(before)
        await page.unroute('**/linked/**')
        await back.click()
        await expect(links).toBeVisible()
      })

      await test.step('Lösen: Der Abschnitt ist fort, und das Ticket nennt den Chat nicht mehr', async () => {
        await byRole('button', `Verknüpfung mit Ticket ${ticket} lösen`, links).click()
        await expect(links).not.toBeAttached()
        expect(await readFile(file, 'utf8')).not.toContain('sessions:')
      })
    })
  })
})
