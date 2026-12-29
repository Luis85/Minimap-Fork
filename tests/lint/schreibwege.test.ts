/**
 * Ersetzt der Hauptprozess eine eigene Datei, geht das über einen gemeinsamen Weg (remote-control/381): `private-file.ts`
 * oder `app-data/json-file.ts`. Wer selbst schreibt und umbenennt, vergisst leicht das Sichern auf die Platte, die Rechte
 * oder den Entwurf eines Abbruchs. Dateien des Projekts schreibt `node-files/` mit eigenen Regeln.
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
  'adapters/app-data/inbox-identity.ts': 'legt die Kennung nur an, wenn es noch keine gibt'
}
const WRITES = /\b(?:writeFile|writeFileSync|createWriteStream)\(/
const REPLACES = /\b(?:rename|renameSync|renameWithRetry|replaceWith)\(/
const writesItself = (code: string): boolean => WRITES.test(code) && REPLACES.test(code)

it('ersetzt eigene Dateien nur über die gemeinsamen Schreibwege', () => {
  const found = readdirSync(ROOT, { recursive: true, encoding: 'utf8' })
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => file.endsWith('.ts') && !file.startsWith('adapters/node-files/'))
    .filter((file) => writesItself(readFileSync(join(ROOT, file), 'utf8')))
  expect(found.toSorted()).toEqual(Object.keys(OWN_WAY).toSorted())
})

it('erkennt einen eigenen Schreibweg', () => {
  expect(writesItself('await writeFile(draft, text)\nawait rename(draft, file)')).toBe(true)
  expect(writesItself('await writePrivateFile(file, text)')).toBe(false)
  expect(writesItself("await writeFile(file, '')")).toBe(false)
})
