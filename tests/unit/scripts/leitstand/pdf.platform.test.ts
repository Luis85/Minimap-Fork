// Das PDF: mit einem nachgebauten Browser, der seinen Aufruf festhält, und einmal echt, wenn einer da ist.
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { findBrowser } from '@scripts/diagrams/browser.mjs'
import { tempFolder, workshop } from './leitstand.testutil.ts'

const RUN = { title: 'Kasse', goal: 'Läuft ohne Netz.', page: 'https://claude.ai/artifact/x' }

/** Schreibt statt eines PDFs die Seite, die es drucken soll, und daneben seine Schalter. */
function fakeBrowser(body: string): string {
  const program = join(tempFolder(), 'browser')
  writeFileSync(
    program,
    `#!${process.execPath}\nconst args = process.argv.slice(2)\nconst fs = require('node:fs')\n${body}`
  )
  chmodSync(program, 0o755)
  return program
}
const PRINTS = `
const out = args.find((one) => one.startsWith('--print-to-pdf=')).slice(15)
fs.writeFileSync(out, JSON.stringify(args) + fs.readFileSync(require('node:url').fileURLToPath(args.at(-1)), 'utf8'))`

const windows = process.platform === 'win32'
describe.skipIf(windows)('Mit einem nachgebauten Browser', () => {
  it('druckt die Fassung ohne Skript ohne eigene Kopfzeile und nennt beide Dateien', async () => {
    const { root, call } = workshop(RUN, { browser: () => fakeBrowser(PRINTS) })
    const { out, exitCode } = await call(['bauen', 'seite'])
    const printed = readFileSync(join(root, 'seite/leitstand.pdf'), 'utf8')
    expect(printed).toContain('--no-pdf-header-footer')
    expect(printed).toContain('@page{size:A4 portrait')
    expect(printed).not.toContain('<script')
    expect(readFileSync(join(root, 'seite/index.html'), 'utf8')).toContain('Als PDF laden')
    expect(exitCode).toBe(0)
    expect(out).toContain('Veröffentlichen: publish_files auf dieselbe Adresse mit index.html, leitstand.pdf')
    expect(out).toContain('"downloads":true')
  })

  it('ersetzt die Uhr des Browsers im PDF, ohne eine Stelle zu verschieben', async () => {
    const dates = "/CreationDate (D:20270707070707+09'00')\\n/ModDate (D:20270707070707Z)\\n/Titel (D:1)"
    const writes = `
const out = args.find((one) => one.startsWith('--print-to-pdf=')).slice(15)
fs.writeFileSync(out, ${JSON.stringify(dates).replaceAll('\\\\n', '\\n')})`
    const { root, call } = workshop(RUN, { browser: () => fakeBrowser(writes) })
    await call(['bauen', 'seite', '--jetzt', '2026-01-05T12:00:00Z'])
    expect(readFileSync(join(root, 'seite/leitstand.pdf'), 'latin1')).toBe(
      "/CreationDate (D:20260105120000+00'00')\n/ModDate (D:20260105120000Z)\n/Titel (D:1)"
    )
  })

  it('nimmt ein altes PDF weg, wenn der Browser scheitert, und lässt den Knopf fort', async () => {
    let browser = fakeBrowser(PRINTS)
    const { root, call } = workshop(RUN, { browser: () => browser })
    await call(['bauen', 'seite'])
    browser = fakeBrowser('process.exit(3)')
    expect((await call(['bauen', 'seite'])).out).toContain('Kein PDF: Der Browser hat keines geschrieben.')
    expect(existsSync(join(root, 'seite/leitstand.pdf'))).toBe(false)
    expect(readFileSync(join(root, 'seite/index.html'), 'utf8')).not.toContain('class="pdf"')
  })
})

it.skipIf(!findBrowser())('schreibt mit dem Browser dieses Rechners ein echtes PDF', { timeout: 90_000 }, async () => {
  const { root, call } = workshop(RUN, { browser: () => findBrowser() })
  await call(['bauen', 'seite'])
  const pdf = readFileSync(join(root, 'seite/leitstand.pdf'), 'latin1')
  expect(pdf).toMatch(/^%PDF-/u)
  // A4 in Punkten; ohne `@page` nähme der Browser das amerikanische Format.
  expect(pdf).toMatch(/\/MediaBox \[0 0 59[45][.\d]* 84[12][.\d]*\]/u)
})

it.skipIf(!findBrowser())('schreibt zur selben Zeit zweimal dasselbe PDF', { timeout: 90_000 }, async () => {
  const { root, call } = workshop(RUN, { browser: () => findBrowser() })
  const pdf = async (folder: string) => {
    await call(['bauen', folder, '--jetzt', '2026-01-05T12:00:00Z'])
    return readFileSync(join(root, folder, 'leitstand.pdf'), 'latin1')
  }
  const first = await pdf('eins')
  expect(first).toContain("/CreationDate (D:20260105120000+00'00')")
  expect(first).toContain('HankenGrotesk')
  expect((await pdf('zwei')) === first).toBe(true)
})
