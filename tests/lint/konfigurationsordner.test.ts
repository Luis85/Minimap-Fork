// Der Konfigurationsordner eines Kontos gehört der CLI (mehrere-konten/02, ADR 0037): Minimap schreibt nichts hinein und
// liest dort keine Anmeldedaten. Geprüft wird jede Datei des Hauptprozesses, die einen solchen Ordner kennt: Sie holt
// aus `node:fs` nur lesende Funktionen und öffnet Dateien nur mit `'r'`. Was sonst sein muss, steht mit Grund in der
// Liste; eine neue Datei fällt auf, eine überholte Ausnahme auch.
import { describe, expect, it } from 'vitest'
import { sources } from './quellen'

const reading = new Set(
  'access constants createReadStream existsSync lstat open readdir readdirSync readFile readFileSync realpath stat statSync'.split(
    ' '
  )
)

/** Datei → andere Funktionen und warum sie keinen Konfigurationsordner treffen oder treffen dürfen. */
const EXCEPTIONS: Record<string, { names: string[]; reason: string }> = {
  'src/main/adapters/node-files/account-folders.ts': {
    names: ['mkdir'],
    reason: '„Konto hinzufügen“ legt nach der Bestätigung den leeren Ordner selbst an, nie etwas darin (Q9).'
  },
  'src/main/adapters/claude-native/sealed-review.ts': {
    names: ['mkdtemp', 'rm'],
    reason: 'Ein eigener leerer Arbeitsordner im temporären Ordner des Systems, danach weggeräumt.'
  },
  'src/main/app/host-parts.ts': {
    names: ['mkdirSync'],
    reason: 'Ordner von Minimap selbst unter den Nutzerdaten; der Zusammenbau reicht claudeDir() nur weiter.'
  },
  'src/main/adapters/claude-data/index.ts': {
    names: ['archiveSession', 'renameSession'],
    reason: 'Umbenennen und Archivieren auf Klick: Das Agent SDK des Anbieters schreibt sein eigenes Transkript.'
  }
}

/** Kennt die Datei einen Konfigurationsordner? Über seinen Namen, die Variable, den Port oder als Adapter von Claude. */
const knowsFolder = ({ file, text }: { file: string; text: string }) =>
  file.startsWith('src/main/') &&
  (/^src\/main\/adapters\/(claude-|quota\/)/.test(file) ||
    /claudeDir|CLAUDE_CONFIG_DIR|AccountFolders|accessOf/.test(text))

const code = (text: string) => text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '')

/** Was die Datei über das Lesen hinaus kann, je Name; `open` mit einem anderen Modus als `'r'` heißt `open(…)`. */
function writes(text: string): string[] {
  const plain = code(text)
  const found = new Set<string>()
  for (const [, names = '', source = ''] of plain.matchAll(
    /import\s+(?!type\b)([^'";]*?)\s+from\s+['"]([^'"]+)['"]/g
  )) {
    const fs = /^(node:)?fs(\/promises)?$/.test(source)
    if (!fs && source !== '@anthropic-ai/claude-agent-sdk') continue
    const list = /^\{([\s\S]*)\}$/.exec(names)?.[1]
    // Das ganze Modul (`import * as fs`) lässt sich nicht prüfen.
    if (list === undefined) found.add(names)
    for (const part of (list ?? '').split(',')) {
      const name = part.trim().split(/\s+as\s+/)[0] ?? ''
      if (!name || name.startsWith('type ')) continue
      if (fs ? !reading.has(name) : /^(rename|archive|delete|tag|fork|unarchive)/.test(name)) found.add(name)
    }
  }
  if (/import\(\s*['"](node:)?fs|require\(\s*['"](node:)?fs/.test(plain)) found.add('import(fs)')
  if (/from\s+['"](?:node:)?fs(?:\/promises)?['"]/.test(plain))
    for (const [call, mode] of plain.matchAll(/\bopen\([^()]*(?:\([^()]*\)[^()]*)*,\s*([^,()]+)\)/g))
      if (!/^['"]r['"]$/.test((mode ?? '').trim())) found.add(call)
  return [...found].sort()
}

const CREDENTIALS = /\.credentials\.json|Claude Code-credentials|find-generic-password|['"`/]auth\.json/

describe('Minimap schreibt nichts in einen Konfigurationsordner', () => {
  it('jede Datei, die einen kennt, liest nur; Ausnahmen stehen mit Grund in der Liste', () => {
    const found = sources.filter(knowsFolder).flatMap(({ file, text }) => {
      const names = writes(text)
      return names.length ? [[file, names] as const] : []
    })
    expect(Object.fromEntries(found)).toEqual(
      Object.fromEntries(Object.entries(EXCEPTIONS).map(([file, { names }]) => [file, names]))
    )
  })

  it('Probe: ein Schreibzugriff fällt auf, ein Lesezugriff nicht', () => {
    expect(writes("import { readFile, writeFile as save } from 'node:fs/promises'")).toEqual(['writeFile'])
    expect(writes("import {\n  cp,\n  type Stats\n} from 'node:fs'")).toEqual(['cp'])
    expect(writes("import * as fs from 'node:fs'")).toEqual(['* as fs'])
    expect(writes("const { rm } = await import('node:fs/promises')")).toEqual(['import(fs)'])
    expect(writes("import { open } from 'node:fs/promises'\nawait open(join(dir, 'a'), 'w')")).toHaveLength(1)
    expect(writes("import { open } from 'node:fs/promises'\nawait open(join(dir, 'a'), 'r')")).toEqual([])
    expect(writes("import type { Stats } from 'node:fs'")).toEqual([])
    expect(knowsFolder({ file: 'src/main/x.ts', text: 'join(host.claudeDir(), name)' })).toBe(true)
    expect(knowsFolder({ file: 'src/main/x.ts', text: 'accounts.accessOf(id)' })).toBe(true)
  })
})

describe('Minimap liest keine Anmeldedaten der CLI', () => {
  it('keine Datei nennt ihre Ablage', () => {
    expect(sources.filter(({ text }) => CREDENTIALS.test(code(text))).map(({ file }) => file)).toEqual([])
  })

  it('Probe: Datei und Schlüsselbund fallen auf', () => {
    expect(CREDENTIALS.test("join(dir, '.credentials.json')")).toBe(true)
    expect(CREDENTIALS.test("join(home, 'auth.json')")).toBe(true)
    expect(CREDENTIALS.test("'Claude Code-credentials'")).toBe(true)
  })
})
