/**
 * Ordner und Pfade in der Liste „Dateien mit Zugangsdaten“ (agenten-zugriff/73, E360) an echten Dateien: Gemessen wird ab
 * dem Projekt, und kein Verweis, kein geöffneter Unterordner und kein Verschieben nimmt etwas aus der Liste.
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { interactionFileCopies } from '@src/main/adapters/node-files/interaction-file-copies'
import { ripgrepFolderSearch } from '@src/main/adapters/ripgrep/folder-search'
import { createToolRegistry, folderTools } from '@src/main/local-agent'
import { agentView } from '@src/main/ports/data-folder'
import { absolutePath, entryPath } from '@src/shared/brands'
import { dataFolderWorld, linkTo, OTHER_CALLERS, type DataFolderWorld } from '@tests/files/data-folder-world'

const refused = { reason: 'credential-file' }
const SECRET = 'TOKEN=GEHEIM'
const TREE = '.claude/worktrees/w'
const at = (path: string) => entryPath(path)

const worlds: DataFolderWorld[] = []
afterEach(async () => {
  for (const world of worlds.splice(0)) await world.dispose()
})

/** Ein Projekt mit den Ordnern `secrets/` und `app/geheim/` in der Liste, dazu ein Worktree darin. */
async function world(credentials: readonly string[] = ['secrets/', 'app/*/geheim/', '.aws/credentials']) {
  const made = await dataFolderWorld(
    'above',
    {},
    {
      credentials,
      beside: {
        '.git/HEAD': 'ref: refs/heads/main\n',
        ...{ 'secrets/a.txt': SECRET, 'secrets/tief/b.txt': SECRET, 'secrets/oeffentlich.pub': SECRET },
        ...{ '.aws/credentials': SECRET, 'app/web/geheim/c.txt': SECRET, 'app/web/offen.txt': 'offen' },
        ...{ 'src/secrets/d.txt': 'offen', [`${TREE}/.git`]: 'gitdir: x\n', [`${TREE}/secrets/e.txt`]: SECRET }
      }
    }
  )
  worlds.push(made)
  return made
}

describe.each(OTHER_CALLERS)('%s', (kind) => {
  it('liest nichts daraus, auch nicht tief darin, in einem Worktree und über Verweise', async () => {
    const { environment: home, files: raw, caller } = await world()
    await linkTo(join(home, 'secrets'), join(home, 'verweis'))
    await linkTo(join(home, 'src'), join(home, 'secrets/hinaus'))
    const files = agentView(raw, caller(kind))
    for (const path of [
      ...['secrets/a.txt', 'secrets/tief/b.txt', 'secrets/oeffentlich.pub', '.aws/credentials'],
      ...['app/web/geheim/c.txt', `${TREE}/secrets/e.txt`, 'verweis/a.txt', 'verweis/tief/b.txt'],
      // Der Name im Ordner zählt, auch wenn er hinausführt.
      'secrets/hinaus/secrets/d.txt'
    ]) {
      expect(await files.readText(home, at(path)), path).toEqual(refused)
      expect(await files.writeText(home, at(path), 'neu', 'any'), path).toEqual(refused)
    }
    expect(await files.createExclusive(home, at('secrets/neu/f.txt'), 'x')).toEqual(refused)
    // Gemessen ab dem Projekt: Derselbe Name weiter unten ist ein gewöhnlicher Ordner, und Namen darf jeder sehen.
    for (const path of ['src/secrets/d.txt', 'app/web/offen.txt'])
      expect(await files.readText(home, at(path)), path).toMatchObject({ text: 'offen' })
    expect(await files.list(home, at('secrets'))).toContainEqual(expect.objectContaining({ name: 'a.txt' }))
  })

  it('ein geöffneter Unterordner öffnet nichts', async () => {
    const { environment: home, files: raw, caller } = await world()
    const files = agentView(raw, caller(kind))
    const inside = (folder: string, path: string) => files.readText(absolutePath(join(home, folder)), at(path))
    expect(await inside('secrets', 'a.txt')).toEqual(refused)
    expect(await inside('secrets/tief', 'b.txt')).toEqual(refused)
    expect(await inside('app', 'web/geheim/c.txt')).toEqual(refused)
    expect(await inside(TREE, 'secrets/e.txt')).toEqual(refused)
    expect(await inside('app', 'web/offen.txt')).toMatchObject({ text: 'offen' })
  })

  it('löscht und verschiebt weder den Ordner noch einen darüber; nichts ändert sich', async () => {
    const { environment: home, files: raw, caller } = await world()
    const files = agentView(raw, caller(kind))
    for (const path of ['secrets', 'app', 'app/web', 'app/web/geheim', '.aws']) {
      expect(await files.probeMove(home, at(path)), path).toEqual(refused)
      expect(await files.remove(home, at(path), { recursive: true }), path).toEqual(refused)
    }
    expect(await readFile(join(home, 'app/web/geheim/c.txt'), 'utf8')).toBe(SECRET)
    // Liegt darin nichts aus der Liste, geht es wie bisher.
    await rm(join(home, 'app/web/geheim'), { recursive: true })
    expect(await files.probeMove(home, at('app'))).toBe('movable')
    expect(await files.remove(home, at('src'), { recursive: true })).toBe('removed')
  })

  it('löscht und verschiebt keinen Worktree und kein eigenes Repository mit so einem Ordner, auch keinen Ordner darüber', async () => {
    const { environment: home, files: raw, caller } = await world()
    await mkdir(join(home, 'fremd/repo2/.git'), { recursive: true })
    await mkdir(join(home, 'fremd/repo2/.aws'))
    await writeFile(join(home, 'fremd/repo2/.aws/credentials'), SECRET)
    const files = agentView(raw, caller(kind))
    for (const path of [TREE, '.claude/worktrees', '.claude', 'fremd/repo2', 'fremd']) {
      expect(await files.probeMove(home, at(path)), path).toEqual(refused)
      expect(await files.remove(home, at(path), { recursive: true }), path).toEqual(refused)
    }
    expect(await readFile(join(home, TREE, 'secrets/e.txt'), 'utf8')).toBe(SECRET)
    expect(await readFile(join(home, TREE, '.git'), 'utf8')).toBe('gitdir: x\n')
    // Ein Verweis dorthin nimmt nichts mit, und ein Worktree ohne solchen Ordner geht wie bisher.
    await linkTo(join(home, TREE), join(home, 'verweis'))
    expect(await files.remove(home, at('verweis'), { recursive: true })).toBe('removed')
    await rm(join(home, TREE, 'secrets'), { recursive: true })
    expect(await files.probeMove(home, at(TREE))).toBe('movable')
    expect(await files.remove(home, at('.claude'), { recursive: true })).toBe('removed')
  })
})

it('ohne die Umgebung sperrt ein Pfadmuster überall, wo es im Pfad vorkommt', async () => {
  const { environment: home, files: raw, rule, caller } = await world()
  const files = agentView(raw, caller('external'))
  for (const path of ['secrets/a.txt', 'src/secrets/d.txt'])
    expect(await files.readTextAt(absolutePath(join(home, path)), 100), path).toBeUndefined()
  expect(await files.readTextAt(absolutePath(join(home, 'app/web/offen.txt')), 100)).toBe('offen')
  expect(await rule.credentials(join(home, 'src/secrets/d.txt'), caller('external'))).toBe(true)
  expect(rule.credentialNames(caller('external'))('src/secrets/d.txt')).toBe(true)
})

it('ein Ordner, der zum Worktree wird, zählt ab der nächsten Frage ab sich selbst', async () => {
  const { environment: home, files: raw, caller } = await world()
  const files = agentView(raw, caller('external'))
  expect(await files.readText(home, at('src/secrets/d.txt'))).toMatchObject({ text: 'offen' })
  await writeFile(join(home, 'src/.git'), 'gitdir: x\n')
  expect(await files.readText(home, at('src/secrets/d.txt'))).toEqual(refused)
})

it('eine Ausnahme als Pfad öffnet genau diese Datei, ein bloßer Name nichts im Ordner', async () => {
  const { environment: home, rule, caller } = await world(['secrets/'])
  const external = caller('external')
  // `*.pub` steht in der Vorgabe der Ausnahmen.
  const asked = { projects: [home] }
  expect(await rule.credentials(join(home, 'secrets/oeffentlich.pub'), external, asked)).toBe(true)
  expect(await rule.credentials(join(home, 'src/oeffentlich.pub'), external, asked)).toBe(false)
})

it('die Suche zeigt keine Zeile daraus, auch nicht aus einem Worktree', async () => {
  const { environment: folder, files } = await world()
  const tools = createToolRegistry(folderTools({ files, search: ripgrepFolderSearch }))
  const used = async (name: string, input: object) => JSON.stringify(await tools.call(name, input, { folder }))
  const found = await used('grep', { pattern: 'GEHEIM|offen' })
  expect(found).toContain('src/secrets/d.txt')
  expect(found).not.toContain('GEHEIM')
  expect(await used('grep', { pattern: 'GEHEIM', path: 'secrets/a.txt' })).toContain('credential-file')
  expect(await used('grep', { pattern: 'GEHEIM', path: 'secrets' })).not.toContain('TOKEN')
})

it('eine Seite des Agenten bekommt keine Kopie; der Besitzer liest wie bisher', async () => {
  const { environment: home, files: raw, rule, root } = await world()
  const copies = interactionFileCopies(join(root, 'staende'), rule)
  expect(await copies.locate(home, 'secrets/a.txt')).toEqual(refused)
  expect(await copies.locate(home, 'src/secrets/d.txt')).toEqual(expect.any(String))
  const owner = agentView(raw, { kind: 'owner' })
  expect(await owner.readText(home, at('secrets/a.txt'))).toMatchObject({ text: SECRET })
})

it('zwei Sichten hintereinander behalten den Grund der ersten, auch bei einem Verweis mit gesperrtem Namen', async () => {
  const { environment: home, files: raw, caller } = await world([])
  await linkTo(join(home, 'app/web/offen.txt'), join(home, '.env'))
  const twice = agentView(agentView(raw, caller('external')), caller('external'))
  expect(await twice.readText(home, at('.env'))).toEqual(refused)
})
