/**
 * Der Ordner der Akten nach einem Aufruf von `claim-pr/pr-record.mjs`, der nichts schreibt (native-pull-requests/30):
 * Ein gescheiterter legt keinen an, und wo sich nichts anlegen lässt, darf ein Aufruf noch lesen.
 */
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RECORD_SCRIPT, contents, recordFolder, start, type Intervention } from './pr-record-eingriff.testutil'

vi.setConfig({ testTimeout: 60_000 })
let dir = ''
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'minimap-akte-ordner-'))
})
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))

const run = (args: readonly string[], input: unknown = '', plan?: Intervention, root = dir) =>
  start(RECORD_SCRIPT, [...args, '--dir', root], { input, ...(plan && { plan }) }).ran
const pull = { number: 7, id: 'PR_7', title: 'Test', headRefName: 'a', url: 'u7', state: 'OPEN', body: '' }
const fresh = ['--new', '--title', 'Neu', '--branch', 'neu']
/** Jede Datei und jeder Ordner unter `dir`. */
const tree = () => readdirSync(dir, { recursive: true }).map(String).sort()

const failing: [name: string, args: string[], input: unknown, plan?: Intervention][] = [
  ['--new ohne Titel', ['--new', '--branch', 'neu'], ''],
  ['--new bei voller Platte', fresh, '', { at: 'cut' }],
  ['--new ohne Recht auf eine Sperre', fresh, '', { at: 'claim', code: 'EACCES' }],
  ['--sync mit unerwarteten Werten', ['--sync'], [{ ...pull, latestReviews: [null] }]],
  ['ohne Schalter bei voller Platte', ['--assignee', 'kim'], pull, { at: 'cut' }]
]

describe('ein gescheiterter Aufruf lässt den Ordner, wie er war', () => {
  it.each(failing)('%s', async (_, args, input, plan) => {
    for (const before of ['', '.minimap', '.minimap/pull-requests']) {
      mkdirSync(join(dir, before), { recursive: true })
      const names = tree()
      const ran = await run(args, input, plan)
      expect(ran.status).toBe(1)
      expect(ran.stderr).not.toBe('')
      expect(ran.stderr).not.toContain('    at ')
      expect(tree()).toEqual(names)
    }
    await run(args, input, plan, join(dir, 'fehlt'))
    expect(existsSync(join(dir, 'fehlt'))).toBe(false)
  })

  it('auch neben anderen, die ihn zugleich brauchen', async () => {
    for (let round = 0; round < 5; round++) {
      const root = join(dir, `runde-${round}`)
      mkdirSync(root)
      const rans = await Promise.all(
        Array.from({ length: 8 }, (_, i) =>
          i % 2 ? run(['--new', '--branch', 'x'], '', undefined, root) : run(['--sync'], [pull], undefined, root)
        )
      )
      expect(rans.filter((_, i) => i % 2 === 0).map((ran) => [ran.status, ran.stderr])).toEqual(
        Array.from({ length: 4 }, () => [0, ''])
      )
      expect(readdirSync(join(root, '.minimap', 'pull-requests'))).toHaveLength(1)
    }
  })
})

const record = (id: string, version: number, labels = '[]') =>
  `---\nschema_version: ${version}\nid: ${id}\ntitle: T\nbranch: ${id}\n` +
  `github: {number: 7, url: u7, state: open, labels: ${labels}, assignees: []}\n---\nText\n`
const row = { number: 7, html_url: 'u7', state: 'open', labels: [], assignees: [] }
const calls = [
  ['--migrate', ['--migrate'], '', record('a', 3), record('a', 2)],
  ['--triage', ['--triage'], [row], record('a', 3), record('a', 3, '[alt]')]
] as const

describe('in einem nur lesbaren Ordner', () => {
  it.each(calls)(
    'endet %s mit 0, wenn nichts zu ändern ist, sonst schreibt es nicht',
    async (_, args, input, done, open) => {
      for (const code of ['EACCES', 'EPERM', 'EROFS']) {
        const plan: Intervention = { at: 'claim', code }
        const folder = recordFolder(dir, { 'a.md': done })
        expect(await run(args, input, plan)).toMatchObject({ status: 0, stdout: '', stderr: '' })
        expect(contents(folder)).toEqual({ 'a.md': done })
        recordFolder(dir, { 'a.md': open })
        const ran = await run(args, input, plan)
        expect(ran.stderr).toContain(`${join(folder, 'a.md')}: Nicht geschrieben (${code})`)
        expect(ran).toMatchObject({ status: 1, stdout: '' })
        expect(contents(folder)).toEqual({ 'a.md': open })
      }
    }
  )

  it.skipIf(process.platform === 'win32' || process.getuid?.() === 0)('ebenso mit echten Rechten', async () => {
    const folder = recordFolder(dir, { 'a.md': record('a', 3) })
    chmodSync(folder, 0o555)
    try {
      expect(await run(['--migrate'])).toMatchObject({ status: 0, stderr: '' })
      expect((await run(['--set', '--id', 'a', '--stage', 'design'])).stderr).toContain('Nicht geschrieben (EACCES)')
      expect(contents(folder)).toEqual({ 'a.md': record('a', 3) })
    } finally {
      chmodSync(folder, 0o755)
    }
  })
})
