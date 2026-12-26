// Die Wege mit eigenem Zugriff neben dem Datei-Port (agenten-zugriff/65, M2-68): Tauscht jemand gleich nach einer Antwort
// der Regel einen Ordner gegen einen Verweis in den Datenordner, kommt nichts heraus, und dort ändert sich nichts.
import { mkdir, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { extensionToolsInProcess } from '@src/main/adapters/extension-tools/in-process'
import { interactionFileCopies } from '@src/main/adapters/node-files/interaction-file-copies'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { ripgrepFolderSearch } from '@src/main/adapters/ripgrep/folder-search'
import { createWorktreePreparation } from '@src/main/git/prepare-worktree'
import { folderTools } from '@src/main/local-agent/folder-tools'
import { createToolRegistry } from '@src/main/local-agent/registry'
import { agentView, type DataFolder } from '@src/main/ports/data-folder'
import type { FolderSearch } from '@src/main/ports/folder-search'
import { pathPlatformFor } from '@src/shared/path-containment'
import { fakeGitCli, gitOutput } from '@tests/fakes/git-cli'
import { fakeSetupShell } from '@tests/fakes/setup-shell'
import { SWAPPED_FILE, SWAPPED_FOLDER, swappableWorld, swapper, swappingRule } from '@tests/files/data-folder-swap'
import { contentsOf, SECRET_NAME, SECRET_TEXT, type DataFolderWorld } from '@tests/files/data-folder-world'

const FILE = `${SWAPPED_FOLDER}/${SWAPPED_FILE}`
const LIMIT = { timeout: 60_000 }

let world: DataFolderWorld | undefined
afterEach(async () => {
  await world?.dispose()
  world = undefined
})

type Way = (rule: DataFolder, world: DataFolderWorld) => Promise<unknown>
const gitView = (rule: DataFolder) => agentView({ ...nodeGitFiles, dataFolder: rule })
const treeOf = async ({ root }: DataFolderWorld) => {
  const tree = join(root, 'baum')
  await mkdir(tree, { recursive: true })
  return tree
}

const ways: Record<string, Way> = {
  'Ticket in einen Worktree': async (rule, given) => {
    const tree = await treeOf(given)
    return gitView(rule).copyFile(join(given.environment, FILE), join(tree, FILE), tree)
  },
  'Datei der Vorbereitung in einen Worktree': async (rule, given) => {
    const tree = await treeOf(given)
    return gitView(rule).copyPlainFile(join(given.environment, FILE), join(tree, FILE), tree)
  },
  'Kopie, deren Ziel getauscht wird': async (rule, given) =>
    gitView(rule).copyFile(
      join(given.environment, 'quelle.md'),
      join(given.environment, SWAPPED_FOLDER, 'neu.md'),
      given.environment
    ),
  'neue Datei einer Review': (rule, given) => gitView(rule).readReviewFile!(given.environment, FILE, 1000),
  'Muster der Vorbereitung': (rule, given) => gitView(rule).readConfig(join(given.environment, FILE)),
  'Vorbereitung ganz': async (rule, given) => {
    const paths = [FILE, `${SWAPPED_FOLDER}/unten/`]
    const preparation = createWorktreePreparation({
      cli: fakeGitCli({ listIgnored: gitOutput(paths.map((path) => `${path}\0`).join('')) }),
      files: { ...nodeGitFiles, dataFolder: rule },
      setup: fakeSetupShell({}),
      platform: 'posix',
      approvals: { approved: () => true, approve: () => {} }
    })
    const agent = { name: 'baum', branch: 'minimap/baum', base: 'main' }
    const report = { phase: () => {}, output: () => {} }
    return preparation.prepare(given.environment, await treeOf(given), agent, report)
  },
  'Datei für eine Interaktionsseite': async (rule, given) => {
    const copies = interactionFileCopies(join(given.root, 'kopien'), rule)
    const target = await copies.locate(given.environment, FILE)
    if (typeof target !== 'string') return target
    return copies.copy({ instance: 'i', fileId: 'f', workdir: given.environment, path: FILE, target })
  }
}

/** Wohin eine Kopie gehen darf, ohne dass etwas aus dem Datenordner darin steht. */
async function copied(given: DataFolderWorld): Promise<string> {
  const all = [...(await contentsOf(given.root))]
  return all
    .filter(([path]) => /^(baum|kopien)\//.test(path))
    .flat()
    .join('\n')
}

it.each(Object.entries(ways))('%s', LIMIT, async (_name, way) => {
  let turns = 0
  for (let turn = 1; ; turn++) {
    const given = (world = await swappableWorld({
      'quelle.md': 'offen',
      '.worktreeinclude': `${SWAPPED_FOLDER}/\n`
    }))
    const before = await contentsOf(given.data)
    const { rule, asked } = swappingRule(given, turn)
    const told = `${JSON.stringify(await way(rule, given))}\n${await copied(given)}`
    expect(told).not.toContain(SECRET_TEXT)
    expect(told).not.toContain(SECRET_NAME)
    // Ohne `openat` lässt sich eine Änderung nur bemerken, nicht verhindern (`door.ts`).
    if (process.platform === 'linux') expect(await contentsOf(given.data)).toEqual(before)
    await given.dispose()
    if (asked() < turn) break
    turns++
  }
  expect(turns).toBeGreaterThan(0)
})

it('der Werkzeugsatz „extensions“ schreibt nichts hinter einen Verweis, der danach entsteht', LIMIT, async () => {
  for (let turn = 1; ; turn++) {
    const given = (world = await swappableWorld())
    const before = await contentsOf(given.data)
    const { rule, asked } = swappingRule(given, turn)
    const tools = extensionToolsInProcess({
      template: join(process.cwd(), 'packages', 'extension-api', 'template'),
      environments: () => [given.environment],
      platform: pathPlatformFor(process.platform),
      dataFolder: rule,
      target: () => ({
        folder: join(given.environment, SWAPPED_FOLDER, 'meine'),
        ask: async () => ({ ok: true, result: {} })
      })
    })
    const answer = await tools.call(given.environment, 'scaffold_extension', {})
    if (process.platform === 'linux') expect(await contentsOf(given.data)).toEqual(before)
    await given.dispose()
    if (asked() >= turn) expect(answer).toHaveProperty('reason')
    else {
      expect(answer).toMatchObject({ ok: true })
      break
    }
  }
})

it('eine Suche nennt nur, was der Agent selbst fände, auch wenn ripgrep hinter den Tausch geriet', LIMIT, async () => {
  const given = (world = await swappableWorld())
  const swap = swapper(given)
  const swapped =
    <Run, Found, End>(search: (run: Run, found: Found) => Promise<End>) =>
    async (run: Run, found: Found) => {
      await swap()
      try {
        return await search(run, found)
      } finally {
        await swap()
      }
    }
  const search: FolderSearch = {
    files: swapped(ripgrepFolderSearch.files),
    lines: swapped(ripgrepFolderSearch.lines)
  }
  const files = { ...environmentFiles, dataFolder: given.rule }
  const told = async (used: FolderSearch, name: string, input: unknown) =>
    JSON.stringify(
      await createToolRegistry(folderTools({ files, search: used })).call(name, input, { folder: given.environment })
    )
  const scope = `${SWAPPED_FOLDER}/unten`
  // Die Nachstellung greift: ripgrep selbst liest dort den Datenordner.
  const raw: string[] = []
  await search.lines(
    { root: given.environment, scope, pattern: '.', ignoreCase: false, perFile: 9, lineLength: 99, signal: noAbort() },
    (matches) => raw.push(...matches.map(({ text }) => text))
  )
  expect(raw).toContain(SECRET_TEXT)
  for (const [name, input] of [
    ['grep', { pattern: '.', path: scope }],
    ['find_files', { pattern: '*', path: scope }]
  ] as const) {
    const answer = await told(search, name, input)
    expect(answer).not.toContain(SECRET_TEXT)
    expect(answer).not.toContain(SECRET_NAME)
    expect(await told(ripgrepFolderSearch, name, input)).toContain('tief.md')
  }
})

const noAbort = () => new AbortController().signal

it('kopiert Inhalt und Rechte und ersetzt nur, wo es soll', async () => {
  const given = (world = await swappableWorld({ 'lauf.sh': 'x'.repeat(600_000) }))
  const tree = await treeOf(given)
  const view = gitView(given.rule)
  const [from, to] = [join(given.environment, 'lauf.sh'), join(tree, 'a', 'b', 'lauf.sh')]
  expect(await view.copyPlainFile(from, to, tree)).toBe('copied')
  expect((await readFile(to)).length).toBe(600_000)
  expect(await view.copyPlainFile(join(given.environment, FILE), to, tree)).toBe('skipped')
  expect(await view.copyFile(join(given.environment, FILE), to, tree)).toBe('copied')
  expect(await readFile(to, 'utf8')).toBe('offen')
  expect(await view.copyFile(join(given.environment, 'fehlt'), to, tree)).toBe('failed')
  await rm(to)
  expect(await view.copyFile(from, to, tree)).toBe('copied')
})
