// Das Skript der Akten im frischen Klon (delivery-system/07): das Bündel allein in einem Ordner ohne `node_modules`, dazu sein Bau.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join, parse as parsePath, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { FIELDS, parseRecordFile } from '../../../scripts/lib/pr-record.mjs'
import { outdated } from '../../../scripts/lib/readable-bundle.mjs'
// Nur der Prozess nutzt diese drei; der Import lässt die CI diesen Test nach einer Änderung an ihnen wählen. Den Einstieg
// scripts/package/pr-record-entry.mjs importiert niemand, er startete sofort; ihn nennt der Test „nennt alle Aufrufe“.
import '../../../scripts/lib/record-file.mjs'
import '../../../scripts/lib/record-folder.mjs'
import { bundleRecordScript, RECORD_SCRIPT } from '../../../scripts/pr-record/bundle.mjs'
import '../../../scripts/pr-record/run.mjs'

const PROCESSES = 30_000
const COMMAND = 'npm run pr-record:build'

let folder: string
let script: string
let committed: string
let built: Awaited<ReturnType<typeof bundleRecordScript>>

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'minimap-pr-record-'))
  script = join(folder, 'pr-record.mjs')
  await copyFile(resolve(RECORD_SCRIPT), script)
  committed = await readFile(script, 'utf8')
  built = await bundleRecordScript()
}, 60_000)
afterAll(() => rm(folder, { recursive: true, force: true }))

const run = (args: string[], input = ''): string =>
  execFileSync(process.execPath, [script, ...args], { cwd: folder, encoding: 'utf8', input })

/** Alle Ordner, in denen Node von `from` aus nach Paketen sucht. */
function packageFolders(from: string): string[] {
  const parent = parsePath(from).dir
  return [join(from, 'node_modules'), ...(parent === from ? [] : packageFolders(parent))]
}

describe('pr-record.mjs ohne installierte Pakete', () => {
  it('legt eine Akte an, ändert sie und gleicht sie mit GitHub ab', { timeout: PROCESSES }, async () => {
    expect(packageFolders(folder).filter((path) => existsSync(path))).toEqual([])
    expect(run(['--fields'])).toBe(FIELDS)

    const file = join(folder, run(['--new', '--title', 'Probe', '--branch', 'feature/probe']).trim())
    const meta = async (): Promise<unknown> => parseRecordFile(await readFile(file, 'utf8'))?.meta
    expect(await meta()).toMatchObject({ title: 'Probe', branch: 'feature/probe', stage: 'ideation', github: null })
    const { id } = (await meta()) as { id: string }

    run(['--set', '--id', id, '--stage', 'design'])
    expect(await meta()).toMatchObject({ id, stage: 'design' })

    const pr = {
      number: 7,
      title: 'Probe auf GitHub',
      url: 'https://github.com/beispiel/projekt/pull/7',
      state: 'OPEN',
      isDraft: true,
      headRefName: 'feature/probe',
      baseRefName: 'main',
      author: { login: 'beispiel' },
      labels: [{ name: 'stage:in-review' }],
      assignees: [],
      comments: [],
      body: '## Worum es geht\n\nEine Probe.',
      createdAt: '2027-01-02T10:00:00Z',
      updatedAt: '2027-01-02T10:00:00Z'
    }
    run(['--sync'], JSON.stringify([pr]))
    expect(await meta()).toMatchObject({ id, title: 'Probe auf GitHub', github: { number: 7 } })
    expect(await readFile(file, 'utf8')).toContain('Eine Probe.')
  })
})

describe('Bündel von pr-record.mjs', () => {
  it(`passt zum Quelltext (sonst: ${COMMAND})`, async () => {
    expect(await outdated(RECORD_SCRIPT, built.code, COMMAND)).toBeUndefined()
  })

  it('nennt bei einer Abweichung und ohne Datei den Befehl zum Neubauen', async () => {
    const stale = join(folder, 'alt.mjs')
    await writeFile(stale, `${built.code}// alt\n`)
    expect(await outdated(stale, built.code, COMMAND)).toContain(COMMAND)
    expect(await outdated(join(folder, 'fehlt.mjs'), built.code, COMMAND)).toContain(COMMAND)
  })

  it('ist lesbar, nennt alle Aufrufe und lädt nur Module von Node', () => {
    expect(committed.split('\n').length).toBeGreaterThan(1000)
    expect(committed).toContain('scripts/package/pr-record-entry.mjs')
    for (const call of ['--new', '--set', '--migrate', '--sync', '--fields'])
      expect(committed.slice(0, committed.indexOf('\n// Lizenz: '))).toContain(call)
    const imports = [...committed.matchAll(/^import .* from "(.+)";$/gm)].map(([, name]) => name)
    expect(imports.length).toBeGreaterThan(0)
    expect(imports.filter((name) => !name?.startsWith('node:'))).toEqual([])
    const required = new Set([...committed.matchAll(/__require\("(.+?)"\)/g)].map(([, name]) => name))
    expect([...required].sort()).toEqual(['buffer', 'process'])
  })

  it('nennt die Lizenz von Minimap und jedes enthaltenen Pakets', async () => {
    const packages = new Set(
      built.modules.flatMap((id) => /.*\/node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(id)?.[1] ?? [])
    )
    expect([...packages]).toEqual(['yaml'])
    expect(committed).toContain('\n// Lizenz: Minimap\n')
    expect(committed).toContain('\n// Lizenz: yaml ')
    for (const line of (await readFile(resolve('node_modules/yaml/LICENSE'), 'utf8')).split(/\r?\n/))
      expect(committed).toContain(line.trim())
  })

  it('enthält keinen Pfad des Baurechners', () => {
    const slashed = committed.replaceAll('\\', '/')
    for (const path of [process.cwd(), homedir(), tmpdir()])
      expect(slashed.includes(`${path.replaceAll('\\', '/')}/`), path).toBe(false)
    expect(committed).not.toMatch(/node_modules|\/home\/|\/Users\/|[A-Z]:\\+Users|#region/)
  })
})
