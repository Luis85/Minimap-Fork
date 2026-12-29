/**
 * Ersetzt der Hauptprozess eine eigene Datei, geht das über einen gemeinsamen Weg (remote-control/381): `private-file.ts`
 * oder `app-data/json-file.ts`. Wer selbst schreibt und umbenennt, vergisst leicht das Sichern auf die Platte, die Rechte
 * oder den Entwurf eines Abbruchs; wer an Ort und Stelle überschreibt, lässt nach einem Abbruch eine halbe Datei zurück.
 * Nur anlegen (`wx`) darf jeder. Dateien des Projekts schreibt `node-files/` mit eigenen Regeln.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const ROOT = 'src/main'
/** Wer selbst schreibt und ersetzt, und warum. */
const OWN_WAY: Readonly<Record<string, string>> = {
  'adapters/private-file.ts': 'der gemeinsame Weg für Dateien nur für den eigenen Nutzer',
  'adapters/app-data/json-file.ts': 'der gemeinsame Weg für Bestände, synchron und der Reihe nach',
  'adapters/app-data/chat-files.ts': 'große Dateien in Stücken, das Ersetzen fragt vorher, ob der Stand noch gilt',
  'adapters/app-data/inbox-host.ts': 'legt Sperren mit fester Kennung an, benennt nur um, was es nicht geben darf',
  'adapters/app-data/inbox-identity.ts': 'legt die Kennung nur an, wenn es noch keine gibt',
  'adapters/app-data/inbox-journal.ts': 'kürzt eine halb geschriebene letzte Zeile und verdichtet unter seiner Sperre',
  'adapters/app-update-request.ts': 'ein leeres Zeichen, nur ob es die Datei gibt, zählt',
  'adapters/electron/diagnostics.ts': 'neue Dateien im Ordner einer Aufzeichnung',
  'adapters/electron/dialog.ts': 'der Nutzer wählt das Ziel im Speicherdialog',
  'adapters/git-cli/sandbox.ts': 'eine Datei von Git in einer Kopie, die gerade entsteht',
  'app/minimap-cli.ts': 'der Nutzer nennt das Ziel auf der Kommandozeile'
}

/** Der Aufruf ab seinem Namen bis zur schließenden Klammer. */
function callAt(code: string, start: number): string {
  let depth = 0
  for (let at = code.indexOf('(', start); at < code.length; at++) {
    if (code[at] === '(') depth++
    else if (code[at] === ')' && --depth === 0) return code.slice(start, at + 1)
  }
  return code.slice(start)
}
const callsOf = (code: string, name: RegExp): string[] =>
  [...code.matchAll(name)].map(({ index }) => callAt(code, index))

const WRITES = /(?<![.\w])(?:writeFile|writeFileSync|createWriteStream)\(/g
const OPENS = /(?<![.\w])(?:open|openSync)\(/g
const REPLACES = /(?<![.\w])(?:rename|renameSync|renameWithRetry|replaceWith|copyFile|copyFileSync)\(/
/** Legt nur an, was es noch nicht gibt. */
const createsOnly = (call: string): boolean => /'wx\+?'/.test(call)

/** Überschreibt eine Datei an ihrem Platz, oder schreibt daneben und ersetzt sie dann selbst. */
function writesItself(code: string): boolean {
  const opened = callsOf(code, OPENS).filter((call) => /'(?:w|wx|r)\+?'/.test(call) && !/'r'/.test(call))
  const writes = [...callsOf(code, WRITES), ...opened]
  return writes.some((call) => !createsOnly(call)) || (writes.length > 0 && REPLACES.test(code))
}

it('ersetzt eigene Dateien nur über die gemeinsamen Schreibwege', () => {
  const found = readdirSync(ROOT, { recursive: true, encoding: 'utf8' })
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => file.endsWith('.ts') && !file.startsWith('adapters/node-files/'))
    .filter((file) => writesItself(readFileSync(join(ROOT, file), 'utf8')))
  expect(found.toSorted()).toEqual(Object.keys(OWN_WAY).toSorted())
})

it.each([
  ['await writeFile(draft, text)\nawait rename(draft, file)', true],
  ["await writeFile(draft, text, { flag: 'wx' })\nawait copyFile(draft, file)", true],
  ["const handle = await open(draft, 'wx')\nawait handle.write(text)\nawait rename(draft, file)", true],
  ['writeFileSync(file, JSON.stringify(value))', true],
  ["await open(file, 'r+')", true],
  ["await writeFile(file, '', { flag: 'wx' })", false],
  ["await open(file, 'r')\nawait rename(file, aside)", false],
  ['await writePrivateFile(file, text)', false]
])('erkennt einen eigenen Schreibweg: %s', (code, own) => expect(writesItself(code)).toBe(own))
