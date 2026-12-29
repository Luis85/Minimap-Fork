/**
 * Dateien mit Zugangsdaten am Datei-Port (agenten-zugriff/73, E331): Ihren Namen kennt jeder, ihren Inhalt nur der
 * Besitzer, auf keinem Weg, auch nicht über einen Verweis, eine Kopie oder ein Umbenennen.
 */
import { readFile, rename } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { interactionFileCopies } from '@src/main/adapters/node-files/interaction-file-copies'
import { ripgrepFolderSearch } from '@src/main/adapters/ripgrep/folder-search'
import { createToolRegistry, folderTools } from '@src/main/local-agent'
import { agentView } from '@src/main/ports/data-folder'
import { entryPath } from '@src/shared/brands'
import { dataFolderWorld, linkTo, OTHER_CALLERS, type DataFolderWorld } from '@tests/files/data-folder-world'

const SECRET = 'TOKEN=GEHEIM'
const refused = { reason: 'credential-file' }
const at = (path: string) => entryPath(...path.split('/'))

const worlds: DataFolderWorld[] = []
afterEach(async () => {
  for (const world of worlds.splice(0)) await world.dispose()
})

async function world() {
  const made = await dataFolderWorld(
    'above',
    { 'innen.md': 'x' },
    {
      beside: {
        'app/.env': SECRET,
        'app/.env.example': 'TOKEN=',
        'app/geteilt.txt': SECRET,
        'app/offen.txt': 'offen'
      }
    }
  )
  worlds.push(made)
  await linkTo(join(made.environment, 'app/.env'), join(made.environment, 'app/verweis.txt'))
  return made
}

describe.each(OTHER_CALLERS)('%s', (kind) => {
  it('liest sie auf keinem Weg und erfährt den Grund, auch über einen Verweis; ihren Namen sieht er', async () => {
    const { environment: home, files: raw, caller } = await world()
    const files = agentView(raw, caller(kind))
    for (const path of ['app/.env', 'app/verweis.txt']) {
      expect(await files.readText(home, at(path)), path).toEqual(refused)
      expect(await files.readLines(home, at(path), { from: 1, count: 5 }), path).toEqual(refused)
      expect(await files.readBytes(home, at(path), 1000), path).toEqual(refused)
      expect(await files.readBytes(home, at(path), 10, { mode: 'start' }), path).toEqual(refused)
      expect(await files.readTextAt(`${home}/${path}` as typeof home, 1000, { follow: true }), path).toBeUndefined()
    }
    const listed = await files.list(home, at('app'))
    expect(Array.isArray(listed) && listed.map(({ name }) => name)).toContain('.env')
    expect(await files.kind(home, at('app/.env'))).toBe('file')
    expect(await files.stat(home, at('app/.env'))).toMatchObject({ kind: 'file' })
    expect(await files.readText(home, at('app/.env.example'))).toMatchObject({ text: 'TOKEN=' })
  })

  it('kommt auch über Schreiben, Löschen und Umbenennen nicht an den Inhalt; nichts ändert sich', async () => {
    const { environment: home, files: raw, caller } = await world()
    const files = agentView(raw, caller(kind))
    const path = at('app/.env')
    let seen = 0
    const see = (text: string | undefined) => {
      seen++
      return text
    }
    expect(await files.update(home, path, see, { create: true })).toEqual(refused)
    expect(await files.writeText(home, path, 'neu', 'any')).toEqual(refused)
    expect(await files.createExclusive(home, at('app/neu/.env.local'), 'neu')).toEqual(refused)
    expect(await files.remove(home, path)).toEqual(refused)
    expect(await files.probeMove(home, path)).toEqual(refused)
    expect(seen).toBe(0)
    expect(await readFile(join(home, 'app/.env'), 'utf8')).toBe(SECRET)
  })
})

it('ein Verweis mit gesperrtem Namen ist zu, auch wenn sein Ziel unverdächtig heißt', async () => {
  const { environment: home, files: raw, caller } = await world()
  await linkTo(join(home, 'app/geteilt.txt'), join(home, '.env'))
  const files = agentView(raw, caller('external'))
  expect(await files.readText(home, at('.env'))).toEqual(refused)
})

it('der Besitzer liest und schreibt sie wie bisher', async () => {
  const { environment: home, files: raw } = await world()
  const files = agentView(raw, { kind: 'owner' })
  const read = await files.readText(home, at('app/.env'))
  expect(read).toMatchObject({ text: SECRET })
  expect(await files.update(home, at('app/verweis.txt'), (text) => `${text}\nB=2`)).toMatchObject({ written: true })
  expect(await readFile(join(home, 'app/.env'), 'utf8')).toBe(`${SECRET}\nB=2`)
})

it('die Suche nennt ihren Namen und keine Zeile daraus; danach gefragt, sagt sie den Grund', async () => {
  const { environment: folder, files } = await world()
  const tools = createToolRegistry(folderTools({ files, search: ripgrepFolderSearch }))
  const used = async (name: string, input: object) => {
    const step = await tools.call(name, input, { folder })
    return step.kind === 'result' ? step.result : undefined
  }
  const grep = JSON.stringify(await used('grep', { pattern: 'TOKEN' }))
  expect(grep).toContain('app/geteilt.txt')
  expect(grep).not.toContain('app/.env:')
  expect(JSON.stringify(await used('find_files', { pattern: '**/.env' }))).toContain('app/.env')
  expect(await used('grep', { pattern: 'TOKEN', path: 'app/.env' })).toEqual(refused)
  expect(await used('read_file', { path: 'app/.env' })).toEqual(refused)
})

it('eine Kopie für eine Seite des Agenten gibt es davon nicht', async () => {
  const { environment: home, rule, root } = await world()
  const copies = interactionFileCopies(join(root, 'staende'), rule)
  expect(await copies.locate(home, 'app/.env')).toEqual(refused)
  expect(await copies.locate(home, 'app/offen.txt')).toEqual(expect.any(String))
})

describe('in einen Worktree', () => {
  it('kopiert `.worktreeinclude` sie mit demselben Namen; dort bleibt sie ebenso zu', async () => {
    const { environment: home, gitFiles: raw, files, root } = await world()
    const tree = join(root, 'baum')
    await rename(join(root, 'anderswo'), tree)
    const seen = agentView(raw)
    expect(await seen.copyPlainFile(join(home, 'app/.env'), join(tree, 'app/.env'), tree)).toBe('copied')
    expect(await agentView(files).readText(tree as typeof home, at('app/.env'))).toEqual(refused)
  })

  it('kopiert sonst nichts daraus, auch nicht unter anderem Namen', async () => {
    const { environment: home, gitFiles: raw, root } = await world()
    const tree = join(root, 'anderswo')
    const copied = await agentView(raw).copyFile(join(home, 'app/.env'), join(tree, 'ticket.md'), tree)
    expect(copied).not.toBe('copied')
  })
})
