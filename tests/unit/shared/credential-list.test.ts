/** Ordner und Pfade in der Liste „Dateien mit Zugangsdaten“ (agenten-zugriff/73, E360): gemessen ab dem Projekt. */
import { describe, expect, it } from 'vitest'
import { CREDENTIAL_FILES } from '@src/shared/credential-files'
import { credentialList, type MeasuredFrom } from '@src/shared/credential-list'

const listed = (patterns: string[], exceptions: string[] = []) => credentialList({ patterns, exceptions }).isListed
const from = (...projects: string[]): MeasuredFrom => ({ projects, isOwnProject: () => false })
const REPO = '/arbeit/repo'

it.each([
  ['secrets/token.txt', true],
  ['secrets/tief/darin/token.txt', true],
  ['secrets\\token.txt', true],
  ['SECRETS/Token.txt', true],
  // Unter Windows derselbe Ordner.
  ['secrets./token.txt', true],
  ['secrets::$INDEX_ALLOCATION/token.txt', true],
  // Der Ordner selbst: Löschen und Umbenennen nähmen ihn aus der Liste.
  ['secrets', true],
  ['app/secrets/token.txt', false],
  ['secrets.md', false],
  ['mein-secrets/token.txt', false]
])('`secrets/` auf %s: %s', (path, hit) => {
  for (const pattern of ['secrets/', 'secrets\\', 'Secrets/'])
    expect(listed([pattern])(`${REPO}/${path}`, from(REPO)), pattern).toBe(hit)
})

it.each([
  ['.aws/credentials', '.aws/credentials', true],
  ['.aws/credentials', '.aws/config', false],
  ['.aws/credentials', 'app/.aws/credentials', false],
  // Als Ordner sperrt es alles darin.
  ['.aws/credentials', '.aws/credentials/a', true],
  ['app/*/geheim-?', 'app/web/geheim-1', true],
  ['app/*/geheim-?', 'app/web/tief/geheim-1', false],
  ['app/*/geheim-?', 'app/web/geheim-12', false],
  ['schlüssel/'.normalize('NFC'), 'SCHLÜSSEL/a'.normalize('NFD'), true]
])('%s auf %s: %s', (pattern, path, hit) => expect(listed([pattern])(`${REPO}/${path}`, from(REPO))).toBe(hit))

describe('wo das Projekt beginnt', () => {
  const isListed = listed(['secrets/', 'app/geheim/'])

  it('ist ein gesperrter Ordner selbst das Projekt oder etwas darin, öffnet das nichts', () => {
    for (const project of ['secrets', 'secrets/tief', 'app/geheim'])
      expect(isListed(`${REPO}/${project}/a.txt`, from(`${REPO}/${project}`)), project).toBe(true)
    expect(isListed(`${REPO}/app/geheim/a.txt`, from(`${REPO}/app`))).toBe(true)
    expect(isListed(`${REPO}/app/offen/a.txt`, from(`${REPO}/app`))).toBe(false)
  })

  it('ein Worktree darin zählt ab seinem eigenen Ordner, auch wenn das nicht feststeht', () => {
    const tree = `${REPO}/.claude/worktrees/w`
    const path = `${tree}/secrets/a.txt`
    const asked = credentialList({ patterns: ['secrets/'], exceptions: [] }).asked(path, [REPO])
    expect(asked).toEqual([tree])
    const answers = (isOwn: boolean | undefined) => isListed(path, { projects: [REPO], isOwnProject: () => isOwn })
    expect([true, undefined, false].map(answers)).toEqual([true, true, false])
    expect(isListed(path, from(REPO, tree))).toBe(true)
  })

  it.each([undefined, {}, from('/ganz/woanders')])('steht es nicht fest, zählt es überall im Pfad: %j', (measured) => {
    expect(isListed('/x/app/secrets/tief/a.txt', measured)).toBe(true)
    expect(isListed('app/secrets', measured)).toBe(true)
    expect(isListed('/x/app/a.txt', measured)).toBe(false)
  })

  it('ein `..` im Pfad misst niemand ab dem Projekt', () => {
    expect(isListed(`${REPO}/x/../app/secrets/a.txt`, from(REPO))).toBe(true)
    expect(isListed(`${REPO}/app/../secrets/a.txt`, from(REPO))).toBe(true)
  })

  it('unter Windows zählen Laufwerk und Schreibung wie im Dateisystem', () => {
    expect(isListed('C:\\Arbeit\\Repo\\Secrets\\a.txt', from('c:/arbeit/repo'))).toBe(true)
    expect(isListed('C:\\Arbeit\\Repo\\web\\Secrets\\a.txt', from('c:/arbeit/repo'))).toBe(false)
  })
})

describe('Ausnahmen', () => {
  const open = (path: string, exceptions: string[], projects = [REPO]) =>
    !listed(['secrets/', '.env', '*.pem'], exceptions)(`${REPO}/${path}`, from(...projects))

  it('ein bloßer Name öffnet nichts in einem gesperrten Ordner, ein Pfad schon', () => {
    expect(open('secrets/beispiel.pub', ['*.pub', 'beispiel.pub'])).toBe(false)
    expect(open('secrets/beispiel.pub', ['secrets/beispiel.pub'])).toBe(true)
    expect(open('secrets/offen/tief/a.txt', ['secrets/offen/'])).toBe(true)
    expect(open('secrets/a.txt', ['secrets/offen/'])).toBe(false)
  })

  it('ein Pfad öffnet auch einen Namen, aber nur ab dem Projekt', () => {
    expect(open('fixtures/.env', ['fixtures/.env'])).toBe(true)
    expect(open('fixtures/tls/a.pem', ['fixtures/'])).toBe(true)
    expect(open('app/fixtures/.env', ['fixtures/.env'])).toBe(false)
    expect(open('fixtures/.env', ['fixtures/.env'], [])).toBe(false)
    // Ab einem Ordner über dem Projekt steht nicht fest, dass dort eines beginnt.
    expect(open('fixtures/.env', ['fixtures/.env'], [`${REPO}/fixtures`])).toBe(false)
  })
})

it('nennt, was in einem Ordner liegen müsste, damit sein Verschieben etwas aus der Liste nähme', () => {
  const { below } = credentialList({ patterns: ['app/*/geheim/', '.env', 'app/x'], exceptions: [] })
  const names = (path: string) =>
    below(`${REPO}/${path}`, from(REPO)).map((rest) => rest.map((fits) => ['web', 'geheim', 'x'].filter(fits)))
  expect(names('app')).toEqual([[['web', 'geheim', 'x'], ['geheim']], [['x']]])
  expect(names('app/web')).toEqual([[['geheim']]])
  expect(names('web')).toEqual([])
  // Ab einem Worktree darin zählt jedes Pfadmuster ganz, eine Ausnahme und ein bloßer Name nie.
  const { inProject } = credentialList({ patterns: ['app/geheim/', '.env'], exceptions: ['app/x'] })
  expect(inProject.map((rest) => rest.map((fits) => ['app', 'geheim', 'x', '.env'].filter(fits)))).toEqual([
    [['app'], ['geheim']]
  ])
})

it('ohne Pfad in der Liste hängt keine Antwort am Projekt', () => {
  expect(credentialList(CREDENTIAL_FILES).hasPaths).toBe(false)
  expect(credentialList({ patterns: [], exceptions: ['a/b'] }).hasPaths).toBe(true)
})
