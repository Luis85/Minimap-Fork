/** Was ein anderer als der Besitzer beim Import nicht liest (workflow-board/84): Datenordner, Zugangsdaten, Git-Ordner. */
import { mkdir, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { nodeMarkdownSource } from '@src/main/adapters/node-files/markdown-source'
import { realPlaces } from '@src/main/adapters/node-files/real-places'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { createDataFolder } from '@src/main/data-folder'
import type { ServiceCaller } from '@src/main/ports/environment-services'
import type { AbsolutePath } from '@src/shared/brands'
import { pathPlatformFor } from '@src/shared/path-containment'
import { OWNER, feature, others, setup } from './import-service.testutil'
import { environment, useWorkflowEnvironment } from './workflow.testutil'

useWorkflowEnvironment()

/** Die Liste mit dem Ordner `secrets/`; Minimaps Datenordner liegt daneben. */
function secretsRule() {
  const profile = join(environment, 'profil') as AbsolutePath
  return createDataFolder({
    ...{ places: realPlaces, platform: pathPlatformFor(process.platform), personalFiles: [] },
    credentialFiles: () => ({ patterns: ['secrets/'], exceptions: ['secrets/Offen.md'] }),
    ...{ folder: profile, sandboxes: join(profile, 'Sandboxes') as AbsolutePath }
  })
}

it('Minimaps Datenordner und Dateien mit Zugangsdaten in der Quelle liest nur der Besitzer', async () => {
  const { parts, as } = setup(undefined, {
    [join(environment, 'docs/Suche.md')]: feature('Suche'),
    [join(environment, 'docs/profil/geheim.md')]: feature('Geheim'),
    [join(environment, 'docs/tief/Tresor-1.md')]: feature('Tresor')
  })
  const folder = join(environment, 'docs/profil') as AbsolutePath
  await mkdir(folder, { recursive: true })
  const dataFolder = createDataFolder({
    ...{ places: realPlaces, platform: pathPlatformFor(process.platform), personalFiles: [] },
    credentialFiles: () => ({ patterns: ['tresor*.md'], exceptions: [] }),
    ...{ folder, sandboxes: join(folder, 'Sandboxes') as AbsolutePath }
  })
  parts.files = { ...environmentFiles, dataFolder }
  const read = async (caller: ServiceCaller, source: string) => {
    const answer = await as(caller, (imports) => imports.open(source))
    return 'reason' in answer ? answer.reason : answer.read.files.map(({ path }) => path)
  }
  const docs = join(environment, 'docs')
  expect(await read(OWNER, docs)).toEqual(['Suche.md', 'profil/geheim.md', 'tief/Tresor-1.md'])
  for (const other of others) {
    expect(await read(other, docs), other.kind).toEqual(['Suche.md'])
    expect(await read(other, folder)).toBe('outside-scope')
  }
})

it('Pfade der Liste zählen ab dem Projekt, auch die Ausnahmen (E360)', async () => {
  const { parts, as } = setup(undefined, {
    '/baum/secrets/Zu.md': feature('Zu'),
    '/baum/secrets/Offen.md': feature('Offen'),
    '/baum/docs/secrets/Frei.md': feature('Frei')
  })
  parts.worktreesOf = async () => ['/baum']
  parts.files = { ...environmentFiles, dataFolder: secretsRule() }
  const read = async (caller: ServiceCaller, source: string) => {
    const answer = await as(caller, (imports) => imports.open(source))
    return 'reason' in answer ? answer.reason : answer.read.files.map(({ path }) => path).toSorted()
  }
  for (const other of others) {
    expect(await read(other, '/baum'), other.kind).toEqual(['docs/secrets/Frei.md', 'secrets/Offen.md'])
    expect(await read(other, '/baum/docs'), other.kind).toEqual(['secrets/Frei.md'])
    expect(await read(other, '/baum/secrets'), other.kind).toEqual(['Offen.md'])
  }
  expect(await read(OWNER, '/baum/secrets')).toEqual(['Offen.md', 'Zu.md'])
})

it.each(others)(
  '$kind importiert nichts aus dem Git-Ordner, auch nicht in anderer Schreibung (E330)',
  async (other) => {
    const { source, as, parts } = setup(undefined, {
      [join(environment, '.git/notizen/Notiz.md')]: feature('Notiz'),
      [join(environment, 'paket/.GIT/Notiz.md')]: feature('Notiz'),
      [join(environment, 'paket/Suche.md')]: feature('Suche'),
      '/baum/.git/Notiz.md': feature('Notiz')
    })
    parts.worktreesOf = async () => ['/baum']
    const { reads } = source
    for (const path of ['.git', '.git/notizen', 'paket/.GIT'].map((name) => join(environment, name)))
      expect(await as(other, (imports) => imports.open(path)), path).toEqual({ reason: 'outside-scope' })
    expect(await as(other, (imports) => imports.open('/baum/.git'))).toEqual({ reason: 'outside-scope' })
    expect(source.reads).toBe(reads)
    const opened = await as(other, (imports) => imports.open(join(environment, 'paket')))
    expect('read' in opened && opened.read.files.map(({ path }) => path)).toEqual(['Suche.md'])
    expect(await as(OWNER, (imports) => imports.open(join(environment, '.git/notizen')))).toHaveProperty('read')
  }
)

it.each(others)(
  '$kind bekommt auch aus einem eigenen Repository darunter nichts aus einem Ordner der Liste',
  async (other) => {
    const inner = join(environment, 'docs/innen')
    await mkdir(join(inner, '.git'), { recursive: true })
    await mkdir(join(environment, 'docs/kein'), { recursive: true })
    const { parts, as } = setup(undefined, {
      [join(inner, 'secrets/Zu.md')]: feature('Zu'),
      [join(inner, 'Suche.md')]: feature('Suche'),
      [join(environment, 'docs/kein/secrets/Frei.md')]: feature('Frei')
    })
    parts.files = { ...environmentFiles, dataFolder: secretsRule() }
    const answer = await as(other, (imports) => imports.open(join(environment, 'docs')))
    expect('read' in answer && answer.read.files.map(({ path }) => path)).toEqual([
      'innen/Suche.md',
      'kein/secrets/Frei.md'
    ])
  }
)

it('Gesperrtes auf der echten Platte fehlt ohne Hinweis, auch mit zerlegtem Umlaut in einem eigenen Repository', async () => {
  const docs = join(environment, 'docs')
  const books = join(docs, 'bu\u0308cher')
  for (const folder of [join(books, '.git'), join(books, 'secrets')]) await mkdir(folder, { recursive: true })
  await writeFile(join(docs, 'Suche.md'), feature('Suche'))
  await writeFile(join(books, 'secrets/zu.md'), feature('Zu'))
  await writeFile(join(books, 'secrets/binaer.md'), new Uint8Array([0]))
  await symlink(join(docs, 'Suche.md'), join(books, 'secrets/verweis.md'))
  const { parts, as } = setup(() => nodeMarkdownSource)
  parts.files = { ...environmentFiles, dataFolder: secretsRule() }
  for (const other of others) {
    const answer = await as(other, (imports) => imports.open(docs))
    if ('reason' in answer) throw new Error(answer.reason)
    expect(
      answer.read.files.map(({ path }) => path),
      other.kind
    ).toEqual(['Suche.md'])
    expect(answer.read.skipped, other.kind).toEqual([])
  }
})

it('gemessen wird je Datei nur ab den Ordnern, in denen die Quelle liegt', async () => {
  const { parts, as } = setup(undefined, { '/baum/docs/Suche.md': feature('Suche') })
  parts.worktreesOf = async () => ['/baum', ...Array.from({ length: 40 }, (_, at) => `/baum-${at}`)]
  const dataFolder = secretsRule()
  const asked = vi.spyOn(dataFolder, 'credentials')
  parts.files = { ...environmentFiles, dataFolder }
  await as(others[0]!, (imports) => imports.open('/baum/docs'))
  const measured = asked.mock.calls.filter(([path]) => path.endsWith('Suche.md')).map(([, , options]) => options)
  expect(measured).toEqual([{ projects: ['/baum'] }, { projects: ['/baum'] }])
})
