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
  'adapters/app-data/json-file.ts':
    'der gemeinsame Weg für Bestände, der Reihe nach; synchron oder mit `updateBehind` nebenher',
  'adapters/app-data/chat-files.ts': 'große Dateien in Stücken, das Ersetzen fragt vorher, ob der Stand noch gilt',
  'adapters/app-data/inbox-host.ts': 'legt Sperren mit fester Kennung an, benennt nur um, was es nicht geben darf',
  'adapters/app-data/inbox-identity.ts': 'legt die Kennung nur an, wenn es noch keine gibt',
  'adapters/app-data/inbox-journal.ts': 'kürzt eine halb geschriebene letzte Zeile und verdichtet unter seiner Sperre',
  'adapters/app-update-request.ts': 'ein leeres Zeichen, nur ob es die Datei gibt, zählt',
  'adapters/device-journal/index.ts': 'hängt je Ereignis eine Zeile an',
  'adapters/electron/diagnostics.ts': 'neue Dateien im Ordner einer Aufzeichnung',
  'adapters/electron/dialog.ts': 'der Nutzer wählt das Ziel im Speicherdialog',
  'adapters/event-journal/index.ts': 'hängt je Ereignis eine Zeile an',
  'adapters/git-cli/sandbox.ts': 'eine Datei von Git in einer Kopie, die gerade entsteht',
  'adapters/grant-journal/index.ts': 'hängt je Ereignis eine Zeile an',
  'adapters/run-archive/index.ts': 'hängt je Familie beendeter Läufe eine Zeile an und nimmt einzelne wieder heraus',
  'app/minimap-cli.ts': 'der Nutzer nennt das Ziel auf der Kommandozeile',
  'diagnostics/logger.ts': 'hängt an das Protokoll an und legt ein volles beiseite'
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

/** Der Aufruf allein oder am Modul (`fs.`, `fsp.`, `promises.`); an anderem heißt derselbe Name etwas anderes. */
const calling = (names: string, flags = ''): RegExp =>
  new RegExp(String.raw`(?<![.\w])(?:(?:fs|fsp|promises|fsPromises)\.){0,2}(?:${names})\(`, flags)
const WRITES = calling('writeFile|writeFileSync|appendFile|appendFileSync|createWriteStream', 'g')
const OPENS = calling('open|openSync', 'g')
const REPLACES = calling('rename|renameSync|renameWithRetry|replaceWith|copyFile|copyFileSync')
/** Zum Schreiben geöffnet, als Zeichen oder als Konstante von Node. */
const TO_WRITE = /'(?:(?:w|a)x?\+?|r\+)'|O_(?:TRUNC|WRONLY|RDWR|APPEND|CREAT)/
/** Legt nur an, was es noch nicht gibt. */
const createsOnly = (call: string): boolean => /'wx\+?'|O_EXCL/.test(call)

/** Überschreibt eine Datei an ihrem Platz, oder schreibt daneben und ersetzt sie dann selbst. */
function writesItself(code: string): boolean {
  const opened = callsOf(code, OPENS).filter((call) => TO_WRITE.test(call))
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
  ['fs.writeFileSync(file, text)', true],
  ['await fs.promises.writeFile(file, text)', true],
  ['await fsp.appendFile(file, line)', true],
  ['openSync(file, constants.O_WRONLY | constants.O_TRUNC)', true],
  ['openSync(file, constants.O_CREAT | constants.O_EXCL | constants.O_WRONLY)', false],
  ['await editor.open(file)', false],
  ["await writeFile(file, '', { flag: 'wx' })", false],
  ["await open(file, 'r')\nawait rename(file, aside)", false],
  ['await writePrivateFile(file, text)', false]
])('erkennt einen eigenen Schreibweg: %s', (code, own) => expect(writesItself(code)).toBe(own))
