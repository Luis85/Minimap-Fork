// Protokolle aus Haupt- und Renderer-Prozess in die Ausgabe des Laufs und in die Fehler des laufenden Falls
// (testarchitektur/75); aus harness.mjs herausgezogen.
import { appendFileSync } from 'node:fs'
import { recordMainLine, recordPageError, recordRendererLine } from './logged-errors.mjs'

/**
 * Gibt Warnungen und Fehler aus Haupt- und Renderer-Prozess aus (wie `captureMainProcessLogs`) und sammelt die
 * Fehler für den laufenden Fall (support/logged-errors.mjs, testarchitektur/75).
 */
export function forwardLogs(app) {
  /** @param {'main' | 'renderer'} source @param {import('@playwright/test').ConsoleMessage} message @param {string} level */
  const show = (source, message, level) => {
    if (level === 'warning' || level === 'error') {
      console.log(`[${source}:${level}] ${message.text()}`)
    }
    // Eine Abweichung vom Vertrag, die der Hauptprozess protokolliert (`src/main/page/outgoing.ts`,
    // im E2E-Build an): `run.mjs` lässt die Stufe scheitern, sobald die Datei etwas enthält
    // (testing/29). Synchron: Die Zeile muss stehen, bevor der Worker endet.
    const mismatches = process.env.MINIMAP_E2E_MISMATCHES
    if (mismatches && source === 'main' && level === 'error' && message.text().includes('passt nicht zum Vertrag'))
      appendFileSync(mismatches, message.text().split('\n')[0] + '\n')
  }
  app.on('console', (message) => show('main', message, recordMainLine(message)))
  /** @param {import('@playwright/test').Page} page */
  const follow = (page) => {
    page.on('console', (message) => {
      recordRendererLine(page, message)
      show('renderer', message, message.type())
    })
    page.on('pageerror', (error) => recordPageError(page, error))
  }
  app.windows().forEach(follow)
  app.on('window', follow)
}
