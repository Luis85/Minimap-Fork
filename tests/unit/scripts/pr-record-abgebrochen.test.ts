/**
 * Eine beschädigte Akte, in deren Kopf der Branchname abbricht oder ein fremdes Zeichen trägt (AS1,
 * native-pull-requests/29): Der Rest ist kein anderer Branch, darum entsteht im Abgleich keine zweite Akte und mit
 * `--new` keine für den Namen, der dort gemeint sein kann.
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { RECORD_SCRIPT, contents, recordFolder } from './pr-record-eingriff.testutil'

vi.setConfig({ testTimeout: 60_000 })
let dir = ''
let folder = ''
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'minimap-akte-abgebrochen-'))
  folder = recordFolder(dir)
})
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))

const run = (args: readonly string[], input: unknown = '') =>
  spawnSync(process.execPath, [RECORD_SCRIPT, ...args, '--dir', dir], {
    encoding: 'utf8',
    input: typeof input === 'string' ? input : JSON.stringify(input)
  })
const fresh = (branch: string) => run(['--new', '--title', 'Neu', '--branch', branch])
const pull = (number: number, branch: string) => ({
  ...{ number, id: `PR_${number}`, title: 'Neu', headRefName: branch, url: `u${number}`, state: 'OPEN', body: '' }
})
const start = '---\nschema_version: 3\nid: pr-csv\n'
/** Der Rest mit einem Fehler, der nichts mit dem Branch zu tun hat. */
const rest = '\n}\nbase: main\n---\n\n# Csv\n'

it.each([
  ['abgeschnitten', `${start}title: Csv\nbranch: feature/cs`, 'feature/csv'],
  ['umbrochen', `${start}title: Csv\nbranch: feature/cs\nv${rest}`, 'feature/csv'],
  ['mit einem Anführungszeichen darin', `${start}branch: feature/c"sv${rest}`, 'feature/csv'],
  ['mit einer Klammer darin', `${start}branch: feature]/csv${rest}`, 'feature/csv'],
  ['mit einem Anführungszeichen dahinter', `${start}branch: release/1.0.1"${rest}`, 'release/1.0.1'],
  ['unter einem offenen Titel', `${start}title: "Csv\nbranch: feature/csv${rest}`, 'feature/csv'],
  ['mit dem Feld der Fassung 1', '---\nschema_version: 1\nnumber: 3\nhead: feature/cs', 'feature/csv']
])('ein Branch %s bekommt keine zweite Akte', (_, text, branch) => {
  const file = join(folder, 'pr-csv.md')
  writeFileSync(file, text)
  for (const ran of [run(['--sync'], [pull(7, branch), pull(8, 'anders')]), run([], pull(7, branch)), fresh(branch)]) {
    expect(ran.stderr).toContain(`${file}: `)
    expect(ran.stderr).toContain('erst reparieren')
    expect(ran.stderr).not.toContain('    at ')
    expect(ran).toMatchObject({ status: 1, stdout: '' })
    expect(contents(folder)).toEqual({ 'pr-csv.md': text })
  }
  const other = fresh('ganz-anders')
  expect(other.stderr).toContain(`${file}: `)
  expect(other.status).toBe(0)
})
