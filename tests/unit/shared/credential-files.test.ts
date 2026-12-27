/** Die Liste „Dateien mit Zugangsdaten“ (agenten-zugriff/73, E331): welche Namen Vorgabe und Muster treffen. */
import { describe, expect, it } from 'vitest'
import {
  CREDENTIAL_FILES,
  CREDENTIAL_PATTERN,
  CREDENTIAL_PATTERN_MAX,
  credentialMatcher,
  credentialPatternProblem
} from '@src/shared/credential-files'

const byDefault = credentialMatcher(CREDENTIAL_FILES)
const only = (...patterns: string[]) => credentialMatcher({ patterns, exceptions: [] })

describe('die Vorgabe', () => {
  it('nennt genau die Muster und Ausnahmen aus dem Ticket', () => {
    expect(CREDENTIAL_FILES).toEqual({
      patterns: ['.env', '.env.*', '.env~', '.envrc', '*.pem', '*.key', '*.p12', '*.pfx', 'id_rsa', 'id_ed25519', 'id_ecdsa', '.npmrc', '.netrc', '.pgpass'], // prettier-ignore
      exceptions: ['.env.example', '.env.sample', '.env.template', '*.pub']
    })
  })

  it.each([
    '.env',
    '.env.local',
    '.env.production.local',
    '.env~',
    '.envrc',
    'ca.pem',
    'server.key',
    'ablage.p12',
    'ablage.pfx',
    'id_rsa',
    'id_ed25519',
    'id_ecdsa',
    '.npmrc',
    '.netrc',
    '.pgpass'
  ])('sperrt %s, in jedem Ordner und mit anderer Groß- und Kleinschreibung', (name) => {
    // prettier-ignore
    for (const path of [name, `app/${name}`, `/voller/pfad/${name}`, `C:\\projekt\\${name}`, `${name.toUpperCase()}`])
      expect(byDefault(path), path).toBe(true)
  })

  it.each(['.env.example', '.env.sample', '.env.template', 'id_rsa.pub', 'server.key.pub'])(
    'lässt die Ausnahme %s offen, in jedem Ordner und mit anderer Groß- und Kleinschreibung',
    (name) => {
      for (const path of [name, `app/tief/${name}`, name.toUpperCase()]) expect(byDefault(path), path).toBe(false)
    }
  )

  it.each(['environment.ts', 'env', 'x.env', 'keyboard.ts', 'monkey', 'id_rsa.md', 'pem', '.envrc.md', ''])(
    'lässt %j offen',
    (name) => expect(byDefault(name)).toBe(false)
  )

  it('meint Dateien, keinen Ordner: was in `.env/` liegt, zählt nach seinem eigenen Namen', () => {
    expect(byDefault('.env/')).toBe(false)
    expect(byDefault('.env/bin/python')).toBe(false)
    expect(byDefault('.env/lib/ca.pem')).toBe(true)
  })
})

it('der Nutzer kann ein Muster der Vorgabe herausnehmen, etwa .envrc', () => {
  const without = credentialMatcher({
    ...CREDENTIAL_FILES,
    patterns: CREDENTIAL_FILES.patterns.filter((name) => name !== '.envrc')
  })
  expect(without('.envrc')).toBe(false)
  expect(without('.env~')).toBe(true)
})

describe('dieselbe Datei in anderer Schreibung', () => {
  it.each(['.env.', '.env ', '.env. .', '.env::$DATA', '.env:x', '.env::$DATA.example', '.ENV:.env.example'])(
    '%j öffnet unter Windows .env und ist zu',
    (name) => expect(byDefault(name)).toBe(true)
  )

  it('Umlaute zählen gleich, ob zusammengesetzt oder nicht, im Namen wie im Muster', () => {
    const [nfc, nfd] = ['schlüssel.txt'.normalize('NFC'), 'schlüssel.txt'.normalize('NFD')]
    expect(nfc).not.toBe(nfd)
    for (const pattern of [nfc, nfd]) for (const name of [nfc, nfd]) expect(only(pattern)(name)).toBe(true)
    expect(only('schl?ssel.txt')(nfd)).toBe(true)
  })

  it('ein umgekehrter Schrägstrich trennt oder gehört zum Namen; im Zweifel ist die Datei zu', () => {
    expect(byDefault('app\\.env')).toBe(true)
    expect(byDefault('a.pub\\.env')).toBe(true)
  })
})

describe('Muster', () => {
  it.each<[string, string, boolean]>([
    ['*geheim*', 'mein-geheimes.txt', true],
    ['a*b*c', 'axxbyybzzc', true],
    ['a*b*c', 'axxbyybzz', false],
    ['zugang-?.json', 'zugang-1.json', true],
    ['zugang-?.json', 'zugang-12.json', false],
    ['a.c', 'abc', false],
    ['(x)+[y]', '(x)+[y]', true]
  ])('%s auf %s: %s', (pattern, name, hit) => expect(only(pattern)(name)).toBe(hit))

  it('mit vielen Sternen wächst die Zeit nicht über das Produkt der Längen', () => {
    const slow = only(...Array.from({ length: 50 }, () => 'a*'.repeat(CREDENTIAL_PATTERN_MAX / 2 - 1) + 'b'))
    const begun = performance.now()
    expect(slow('a'.repeat(4096))).toBe(false)
    expect(performance.now() - begun).toBeLessThan(2_000)
  })

  it.each([
    ['', 'empty'],
    ['   ', 'empty'],
    ['a'.repeat(CREDENTIAL_PATTERN_MAX + 1), 'too-long'],
    ['config/.env', 'folder'],
    ['config\\.env', 'folder'],
    ['.env:x', 'character'],
    ['a\nb', 'character'],
    ['*', 'only-wildcards'],
    ['*.*', 'only-wildcards'],
    ['??', 'only-wildcards'],
    [' .env', 'edge'],
    ['.env.', 'edge'],
    ['.env ', 'edge']
  ])('%j geht nicht: %s', (pattern, problem) => expect(credentialPatternProblem(pattern)).toBe(problem))

  it('Grund und Schema sind sich einig', () => {
    const samples = [...CREDENTIAL_FILES.patterns, ...CREDENTIAL_FILES.exceptions, 'ä*', '.a', 'a b', '* a', 'a.', ' a', '*', 'a:b', 'a/b', 'a\\b', 'a\nb', 'a\r', ''] // prettier-ignore
    for (const one of samples)
      expect(CREDENTIAL_PATTERN.test(one), JSON.stringify(one)).toBe(credentialPatternProblem(one) === undefined)
  })
})
