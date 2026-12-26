/**
 * Was trotz der Sperre offen bleibt (agenten-zugriff/65): die Sandboxes im Datenordner, der Ordner der einen Erweiterung
 * für den Werkzeugsatz „extensions“, und eine Datei, die der Mensch im Fenster für seine Nachricht wählt.
 */
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { Readable } from 'node:stream'
import { afterEach, describe, expect, it } from 'vitest'
import { runExtensionToolsServer } from '@src/main/adapters/extension-tools/server-run'
import { extensionToolsInProcess } from '@src/main/adapters/extension-tools/in-process'
import { agentView } from '@src/main/ports/data-folder'
import type { ToolRegistry } from '@src/main/ports/local-tools'
import { prepareContext } from '@src/main/sessions/native-context'
import { absolutePath, ROOT_ENTRY, type AbsolutePath } from '@src/shared/brands'
import { native } from '@src/shared/contract/native'
import { FOLDER_SERVER_DATA, FOLDER_SERVER_SANDBOXES } from '@src/shared/mcp/folder-server'
import { pathPlatformFor } from '@src/shared/path-containment'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import {
  dataFolderWorld,
  linkTo,
  OTHER_CALLERS,
  SECRET_NAME,
  SECRET_TEXT,
  type DataFolderWorld
} from '@tests/files/data-folder-world'
import { folderRegistry, ownRegistry } from '@tests/files/data-folder-tools'
import * as v from 'valibot'

const LIMIT = { timeout: 60_000 }
let world: DataFolderWorld | undefined
afterEach(async () => {
  await world?.dispose()
  world = undefined
})

async function use(registry: ToolRegistry, folder: AbsolutePath, name: string, input: unknown): Promise<string> {
  const step = await registry.call(name, input, { folder })
  const result = step.kind === 'result' ? step.result : await step.apply()
  return JSON.stringify(result)
}

describe('Sandboxes im Datenordner', () => {
  it.each([
    ['projekt', folderRegistry, 'grep'],
    ['projekt.worktrees/baum', folderRegistry, 'grep'],
    ['projekt', ownRegistry, 'search'],
    ['projekt.worktrees/baum', ownRegistry, 'search']
  ] as const)('Lesen, Schreiben und Suchen gehen: %s', LIMIT, async (place, registryOf, search) => {
    world = await dataFolderWorld('above', {
      'Sandboxes/sand/projekt/a.md': 'Fund',
      'Sandboxes/sand/projekt.worktrees/baum/a.md': 'Fund',
      [`whiteboards/${SECRET_NAME}.md`]: `Fund ${SECRET_TEXT}`
    })
    const folder = absolutePath(join(world.sandboxes, 'sand', place))
    const registry = registryOf(world)
    expect(await use(registry, folder, 'read_file', { path: 'a.md' })).toContain('Fund')
    await use(registry, folder, 'write_file', { path: 'neu.md', content: 'neuer Fund' })
    expect(await readFile(join(folder, 'neu.md'), 'utf8')).toBe('neuer Fund')
    expect(await use(registry, folder, search, { pattern: 'Fund' })).toContain('neu.md')
    // Ein Verweis zu den Whiteboards führt nicht hinaus.
    await linkTo(join(world.data, 'whiteboards'), join(folder, 'tafel'))
    for (const [name, input] of [
      ['read_file', { path: `tafel/${SECRET_NAME}.md` }],
      ['list_dir', { path: 'tafel' }],
      [search, { pattern: 'Fund' }]
    ] as const) {
      const told = await use(registry, folder, name, input)
      expect(told).not.toContain(SECRET_TEXT)
      expect(told.replace(JSON.stringify(input).slice(1, -1), '')).not.toContain(`${SECRET_NAME}.md:`)
    }
  })

  it('von der Umgebung darüber aus erscheinen ihre Dateien mit ihrem Pfad', LIMIT, async () => {
    world = await dataFolderWorld('above', {
      'Sandboxes/sand/projekt/a.md': 'Fund',
      [`whiteboards/${SECRET_NAME}.md`]: `Fund ${SECRET_TEXT}`
    })
    const told = await use(folderRegistry(world), world.environment, 'grep', { pattern: 'Fund' })
    expect(told).toContain('Sandboxes/sand/projekt/a.md')
    expect(told).not.toContain(SECRET_NAME)
  })
})

describe('Werkzeugsatz „extensions“ im Datenordner', () => {
  it(
    'legt die Erweiterung an und baut sie; read_file und ein Ordner daneben bleiben zu',
    { timeout: 120_000 },
    async () => {
      world = await dataFolderWorld('above', { [`extensions/andere/${SECRET_NAME}.md`]: SECRET_TEXT })
      const { data, environment, rule } = world
      const folder = join(data, 'extensions', 'meine')
      const calls = (target: string) =>
        extensionToolsInProcess({
          template: join(process.cwd(), 'packages', 'extension-api', 'template'),
          environments: () => [environment],
          platform: pathPlatformFor(process.platform),
          dataFolder: rule,
          target: () => ({ folder: target, ask: async () => ({ ok: true, result: {} }) })
        })
      const tools = calls(folder)
      expect(await tools.call(environment, 'scaffold_extension', { name: 'Meine' })).toMatchObject({ ok: true })
      expect(await tools.call(environment, 'validate_manifest', {})).toMatchObject({ ok: true })
      // Ein Ersatz für vite, wie in `build.test.ts`: Er schreibt nur die Bündel des Manifests.
      const vite = join(folder, 'node_modules', 'vite')
      await mkdir(join(vite, 'bin'), { recursive: true })
      await writeFile(join(vite, 'package.json'), '{ "type": "commonjs" }')
      await writeFile(
        join(vite, 'bin', 'vite.js'),
        `const fs = require('node:fs')
fs.mkdirSync('dist', { recursive: true })
for (const file of ['renderer.js', 'main.js']) fs.writeFileSync('dist/' + file, '')`
      )
      expect(await tools.call(environment, 'build_extension', {})).toMatchObject({ ok: true })
      expect(JSON.parse(await readFile(join(folder, 'extension.json'), 'utf8'))).toMatchObject({ id: 'meine' })

      const read = await use(folderRegistry(world), environment, 'read_file', {
        path: world.entry('extensions/meine/extension.json')
      })
      expect(read).not.toContain('"id"')
      // Kein Ordner einer Erweiterung: gesperrt wie der übrige Datenordner.
      for (const target of [join(data, 'whiteboards'), join(data, 'extensions')])
        expect(await calls(target).call(environment, 'scaffold_extension', {})).toHaveProperty('reason')
    }
  )
})

describe('Der eigene Ordner der Werkzeuge „extensions“ ist nie ein Verweis (M2-69)', () => {
  it.each(['.minimap/extensions/andere', '.minimap/extensions', '.minimap'])(
    'ein Verweis %s in eine andere installierte Erweiterung bleibt zu',
    LIMIT,
    async (linked) => {
      world = await dataFolderWorld('beside', {})
      const { data, environment, rule } = world
      await mkdir(join(data, 'extensions', 'andere'))
      const goal = { '.minimap/extensions/andere': 'extensions/andere', '.minimap/extensions': 'extensions' }[linked]
      await mkdir(dirname(join(environment, linked)), { recursive: true })
      await linkTo(join(data, goal ?? ''), join(environment, linked))
      const folder = join(environment, '.minimap', 'extensions', 'andere')
      expect(await rule.closed(folder, { kind: 'extension-tools', folder })).toBe(true)
      expect(await rule.closed(join(folder, 'neu.md'), { kind: 'extension-tools', folder })).toBe(true)
      const tools = extensionToolsInProcess({
        template: join(process.cwd(), 'packages', 'extension-api', 'template'),
        environments: () => [environment, data],
        platform: pathPlatformFor(process.platform),
        dataFolder: rule,
        target: () => ({ folder, ask: async () => ({ ok: true, result: {} }) })
      })
      expect(await tools.call(data, 'scaffold_extension', { name: 'Andere' })).toHaveProperty('reason')
      expect(await readdir(join(data, 'extensions', 'andere'))).toEqual([])
      // Im eigenen Prozess des Servers ebenso: Der Ordner kann seit der Freigabe ein Verweis geworden sein.
      const answered = async (dataFolder: string | undefined) => {
        const env = { MINIMAP_EXTENSION_FOLDER: folder, [FOLDER_SERVER_DATA]: dataFolder }
        const lines: string[] = []
        const request = { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'scaffold_extension' } }
        await runExtensionToolsServer({
          env: { ...env, [FOLDER_SERVER_SANDBOXES]: join(data, 'Sandboxes') },
          stdin: Readable.from([`${JSON.stringify(request)}\n`]),
          write: (text) => void lines.push(text),
          dataFolderOf: () => rule
        })
        return lines.join('')
      }
      expect(await answered(data)).toContain('outside')
      expect(await answered(undefined)).toContain('outside')
      expect(await readdir(join(data, 'extensions', 'andere'))).toEqual([])
    }
  )

  it('eine installierte Erweiterung, die selbst ein Verweis auf eine andere ist, bleibt zu', LIMIT, async () => {
    world = await dataFolderWorld('above', {})
    const { data, rule } = world
    await mkdir(join(data, 'extensions', 'andere'))
    await linkTo(join(data, 'extensions', 'andere'), join(data, 'extensions', 'meine'))
    const folder = join(data, 'extensions', 'meine')
    expect(await rule.closed(folder, { kind: 'extension-tools', folder })).toBe(true)
  })
})

describe('extensions/<id> als geöffnete Umgebung (E283)', () => {
  it('Lesen, Schreiben, Listen und Suchen sind je Art von Aufrufer zu, der Besitzer darf', async () => {
    world = await dataFolderWorld('inside', { 'a.md': SECRET_TEXT })
    const { environment, files, entry, caller } = world
    const file = entry('a.md')
    const actions = (view: typeof files) => [
      view.readText(environment, file),
      view.list(environment, ROOT_ENTRY),
      view.update(environment, file, () => 'anders'),
      view.createExclusive(environment, entry('neu.md'), 'neu')
    ]
    for (const kind of OTHER_CALLERS)
      for (const answer of await Promise.all(actions(agentView(files, caller(kind)))))
        expect(answer, kind).toEqual({ reason: 'outside' })
    expect(await readFile(join(environment, 'a.md'), 'utf8')).toBe(SECRET_TEXT)
    for (const answer of await Promise.all(actions(agentView(files, { kind: 'owner' }))))
      expect(answer).not.toHaveProperty('reason')
  })
})

describe('Was der Mensch im Fenster auswählt', () => {
  it('geht als Verweis seiner Nachricht mit, auch aus dem Datenordner', async () => {
    world = await dataFolderWorld('above', { [`${SECRET_NAME}.md`]: SECRET_TEXT })
    const provider = fakeNativeProvider()
    provider.capabilities = async () => ({
      value: {
        version: '1',
        models: [{ id: 'm', images: false, efforts: [], defaultEffort: null }],
        profiles: ['read-only'],
        features: { references: 'confirmed', attachments: 'confirmed' }
      }
    })
    const references = [{ kind: 'file' as const, entry: world.entry(`${SECRET_NAME}.md`) }]
    const draft = v.parse(native.start.input, {
      ...{ sessionId: '75cc9116-cc41-48df-a12e-8daf5cd164a1', commandId: 'id', prompt: 'Lies das', references },
      options: { model: 'm', effort: null, profile: 'read-only' }
    })
    const sent = await prepareContext(provider, world.environment, world.files, draft, async () => false)
    expect(sent).toEqual({ value: [{ index: 0, text: SECRET_TEXT }] })
  })
})
