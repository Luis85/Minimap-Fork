// Der statische Build der Clickdummy-Werkbank (technik/251): Das Beispiel als eine Datei, geöffnet über file:/// ohne
// Server. `npm run test:web` baut es vorher (`npm run clickdummy:build -- beispiel`); einzeln erst bauen, dann
// `npx playwright test --config tests/web/playwright.config.mjs clickdummy-static`.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, test } from '@playwright/test'

const file = join(import.meta.dirname, '../../scripts/clickdummy/beispiel/dist/clickdummy.html')
const address = (hash) => `${pathToFileURL(file).href}${hash}`

/** Fehler der Seite, Fehler und Warnungen der Konsole und jede Anfrage, die nicht ankam (etwa eine fehlende Datei). */
function watchPage(page) {
  const problems = []
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`))
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) problems.push(`${message.type()}: ${message.text()}`)
  })
  page.on('requestfailed', (request) => problems.push(`requestfailed: ${request.url().slice(0, 120)}`))
  return { expectQuiet: () => expect(problems).toEqual([]) }
}

test.beforeAll(() => {
  if (!existsSync(file)) throw new Error('Kein statischer Build: erst npm run clickdummy:build -- beispiel')
})

test('zeichnet das Beispiel über file:/// mit den Schriften der App', async ({ page }) => {
  const watch = watchPage(page)
  await page.goto(address('#start'))
  await expect(page.getByText('Leuchtturm', { exact: true })).toBeVisible()
  await expect(page.getByText('Entwurf: Neu in dieser Version')).toHaveCount(0)
  // Die Schriften liegen als data:-Adresse in der Datei; jede lädt, keine fehlt.
  const fonts = await page.evaluate(async () => {
    const families = ['16px Inter', '16px "Source Serif 4"', '16px "JetBrains Mono"']
    return Promise.all(families.map(async (family) => (await globalThis.document.fonts.load(family)).length))
  })
  expect(fonts.every((loaded) => loaded > 0)).toBe(true)
  watch.expectQuiet()
})

test('öffnet Zustand und Panel aus dem Hash und wechselt den Zustand im Panel', async ({ page }) => {
  const watch = watchPage(page)
  await page.goto(address('#hinweis&panel'))
  await expect(page.getByText('Entwurf: Neu in dieser Version')).toBeVisible()
  const panel = page.getByRole('complementary', { name: 'Prototyp' })
  await expect(panel).toBeVisible()
  await panel.getByRole('button', { name: 'Startseite' }).click()
  await expect(page.getByText('Entwurf: Neu in dieser Version')).toHaveCount(0)
  await expect(page).toHaveURL(/#start&panel$/)
  watch.expectQuiet()
})

test('lädt nach einem Randfall im Panel die Datei mit dessen Daten neu', async ({ page }) => {
  const watch = watchPage(page)
  await page.goto(address('#start&panel'))
  await expect(page.getByText('Leuchtturm', { exact: true })).toBeVisible()
  await page.getByRole('checkbox', { name: 'Noch kein Ordner geöffnet' }).check()
  await expect(page).toHaveURL(/#start&keine-orte&panel$/)
  await expect(page.getByText('Leuchtturm', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('checkbox', { name: 'Noch kein Ordner geöffnet' })).toBeChecked()
  watch.expectQuiet()
})
