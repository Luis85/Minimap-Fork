/** Ob ein freier Text den Datenordner nennt, auch mit Leerzeichen im Pfad (git/14). */
import { describe, expect, it } from 'vitest'
import { namedIn } from '@src/main/data-folder/named'

const lower = (text: string) => text.toLowerCase()
const exact = (text: string) => text
const ENTRY = 'Library/Application Support/Minimap'
const mac = namedIn({ full: [`/Users/max muster/${ENTRY}`], entries: [ENTRY], open: ['Sandboxes'] }, lower)
const plainName = namedIn({ full: ['/p/daten'], entries: ['daten'], open: [] }, exact)

describe('ein Ordner mit Leerzeichen im Pfad', () => {
  it.each([
    `${ENTRY}/geheim.json`,
    `siehe ${ENTRY}/geheim.json, Zeile 3`,
    `siehe ${ENTRY}.`,
    `/Users/Max Muster/${ENTRY}/geheim.json`,
    `~/${ENTRY}/geheim.json`,
    `[Datei](<${ENTRY}/geheim.json>)`,
    `[Datei](../../${ENTRY.replace(' ', '%20')}/geheim.json)`,
    `https://github.com/a/b/blob/x/${ENTRY.replace(' ', '%20')}/geheim.json`,
    `rename from ${ENTRY}/geheim.json`,
    `+++ b/${ENTRY}/geheim.json`,
    `file=${ENTRY}/geheim.json`,
    `cat ${ENTRY.replace(' ', '\\ ')}/geheim.json`,
    `library/application support/minimap/geheim.json`,
    `${ENTRY}/Sandboxes/../geheim.json`,
    `Library/./Application Support/././Minimap//./geheim.json`,
    `Library/%2e/Application%20Support/Minimap/geheim.json`,
    `Library\\.\\Application Support\\Minimap\\geheim.json`,
    `${ENTRY}/Sandboxes-alt/x`,
    `${ENTRY}/Sandboxes/a und ${ENTRY}/geheim.json`
  ])('steht in: %s', (text) => {
    expect(mac(text)).toBe(true)
  })

  it.each([
    'Library/Application Support/Andere/x.json',
    `${ENTRY}-alt/x.json`,
    `${ENTRY}.alt/x.json`,
    `Meine${ENTRY}/x.json`,
    'Minimap speichert unter Application Support',
    `${ENTRY}/Sandboxes/eins/src/a.ts`,
    `${ENTRY}/./Sandboxes/eins/src/a.ts`,
    'Library/.Application Support/Minimap/x.json',
    'src/csv.ts 100% fertig %zz'
  ])('steht nicht in: %s', (text) => {
    expect(mac(text)).toBe(false)
  })

  it('Windows schreibt ihn mit umgekehrten Schrägstrichen, auch doppelt', () => {
    const folder = 'C:\\Users\\Max Muster\\AppData\\Roaming\\Minimap'
    const windows = namedIn({ full: [folder], entries: [], open: [] }, lower)
    expect(windows(`${folder}\\geheim.json`)).toBe(true)
    expect(windows(`"${folder.replaceAll('\\', '\\\\')}\\\\geheim.json"`)).toBe(true)
    expect(windows('file:///c:/users/max%20muster/appdata/roaming/minimap/geheim.json')).toBe(true)
    expect(windows('C:\\Users\\Max Muster\\AppData\\Roaming\\Andere')).toBe(false)
  })

  it('ein einzelner Name zählt nur mit Schrägstrich', () => {
    const named = namedIn({ full: [], entries: ['Minimap Daten'], open: [] }, exact)
    expect(['Minimap Daten/x', 'siehe ./Minimap Daten'].map(named)).toEqual([true, true])
    expect(named('Minimap Daten sichern')).toBe(false)
  })
})

it('ein Name ohne Leerzeichen zählt nur als Beginn eines Pfads, nicht als Wort und nicht weiter unten', () => {
  const texts = ['a/daten/x', 'file=daten/x', '../../daten/x', '/p/daten']
  expect(texts.map(plainName)).toEqual([true, true, true, true])
  expect(['die daten fehlen', 'src/daten/x', 'daten-alt/x', 'c/daten/x'].map(plainName)).toEqual([
    ...[false, false, false, false]
  ])
})

it('lange Zeilen bleiben schnell', () => {
  const started = performance.now()
  for (const part of [`${ENTRY}/Sandboxes/`, '../', './', '/.', 'a/', 'Library/Application ', '%20'])
    mac(part.repeat(50_000))
  expect(performance.now() - started).toBeLessThan(3_000)
})
