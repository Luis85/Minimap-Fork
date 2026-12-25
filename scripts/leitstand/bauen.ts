/** Schreibt die Seite und, wenn ein Browser da ist, dieselbe Seite als PDF daneben, und sagt, was damit zu tun ist. */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { writePdf } from '../diagrams/browser.mjs'
import type { Overview } from './rechnen.ts'
import { fontFaces } from './schrift.ts'
import { PDF, toHtml } from './seite.ts'

const OWNER = ['answers', 'steuerung', 'nachrichten'].map((path) => ({ path, read: 'owner', write: 'owner' }))
/** Was die Seite im Artefakt braucht; Antworten, Tempo und Nachrichten sieht nur der Besitzer. */
const CAPABILITIES = { db: { rules: OWNER }, downloads: true }

const NO_BROWSER =
  'Kein PDF: Auf diesem Rechner ist kein Chrome, Edge oder Chromium (eigener Pfad in MINIMAP_DIAGRAM_BROWSER). Die Seite hat darum keinen Knopf dafür.'
const NO_PDF = 'Kein PDF: Der Browser hat keines geschrieben. Die Seite hat darum keinen Knopf dafür.'

/**
 * Der Browser schreibt seine eigene Uhr in das PDF. Dort steht jetzt der Zeitpunkt des Leitstands, Zeichen für Zeichen
 * gleich lang, damit die Stellen im Verzeichnis des PDFs stimmen.
 */
function stampPdf(file: string, updated: string): void {
  const digits = updated.replace(/\D/gu, '').slice(0, 14)
  const text = readFileSync(file, 'latin1')
  const stamped = text.replace(/(\/(?:CreationDate|ModDate) ?\(D:)\d{14}(?:[+-]\d\d'\d\d)?/gu, (whole, start: string) =>
    (start + digits + "+00'00").slice(0, whole.length)
  )
  writeFileSync(file, stamped, 'latin1')
}

async function pdfProblem(
  state: Overview,
  fonts: string,
  file: string,
  browser: string | undefined
): Promise<string | undefined> {
  // Ein PDF vom letzten Mal gäbe einen alten Stand als neuen aus.
  rmSync(file, { force: true })
  if (!browser) return NO_BROWSER
  if (!(await writePdf(browser, toHtml(state, { print: true, fonts }), file))) return NO_PDF
  stampPdf(file, state.updated)
  return undefined
}

/** `folder` und `browser` sind absolute Pfade, `source` ist der Ordner dieses Moduls. */
export async function build(
  state: Overview,
  { folder, browser, source }: { folder: string; browser: string | undefined; source: string }
): Promise<string> {
  const fonts = fontFaces(source)
  mkdirSync(folder, { recursive: true })
  const [page, pdf] = [join(folder, 'index.html'), join(folder, PDF)]
  const problem = await pdfProblem(state, fonts, pdf, browser)
  writeFileSync(page, toHtml(state, { pdf: !problem, fonts }))
  const files = problem ? [page] : [page, pdf]
  const names = problem ? 'index.html' : `index.html, ${PDF}`
  const again = `Adresse: ${state.page}\nVeröffentlichen: publish_files auf dieselbe Adresse mit ${names}${problem ? `; remove: ["${PDF}"]` : ''}`
  const first = `Adresse: noch keine. Mit publish_files neu anlegen (${names}), dann: npm run leitstand -- vorhaben --seite <adresse>`
  return [
    `Geschrieben: ${files.join(', ')}`,
    ...(problem ? [problem] : []),
    state.page ? again : first,
    `Fähigkeiten (declare_capabilities, einmal je Adresse): ${JSON.stringify(CAPABILITIES)}`
  ].join('\n')
}
