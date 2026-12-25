/**
 * Was ein Skript an einer Akte nicht ändert, bleibt Wert für Wert stehen (native-pull-requests/27 und 28): mit echten
 * Dateien über `claim-pr/pr-record.mjs`.
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parse } from 'yaml'

vi.setConfig({ testTimeout: 60_000 })
const script = join(process.cwd(), '.claude/skills/claim-pr/pr-record.mjs')
let dir = ''
let folder = ''
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'minimap-akte-werte-'))
  folder = join(dir, '.minimap', 'pull-requests')
  mkdirSync(folder, { recursive: true })
})
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))

const run = (args: string[], input: unknown = '') =>
  spawnSync(process.execPath, [script, ...args, '--dir', dir], {
    encoding: 'utf8',
    input: typeof input === 'string' ? input : JSON.stringify(input)
  })
const put = (id: string, text: string) => writeFileSync(join(folder, `${id}.md`), text)
const get = (id: string) => readFileSync(join(folder, `${id}.md`), 'utf8')
const record = (id: string, lines: string, version: string = 'schema_version: 3\n') =>
  `---\n${version}id: ${id}\ntitle: Test\nbranch: ${id}\n${lines}\n---\nText\n`
/** Der Kopf samt letztem Umbruch, wie er in der Datei steht. */
const headIn = (text: string) =>
  parse(/^---\n([\s\S]*?\n)---\n/.exec(text)![1]!, { logLevel: 'error' }) as Record<string, unknown>
const github = (number: number, more = '') =>
  `github: {number: ${number}, url: u${number}, state: open, labels: [], assignees: []${more}}`

describe('Werte einer Akte in den Skripten', () => {
  it.each([
    ['mehrere Umbrüche am Ende des Kopfs', 'eigen: |+\n  a\n\n\n'],
    ['gefaltet mit Umbrüchen am Ende', 'eigen: >+\n  a\n  b\n\n']
  ])('bleiben beim Ändern und Heben: %s', (_, lines) => {
    put('a', record('a', lines))
    put('b', record('b', lines, 'schema_version: 2\n'))
    const before = headIn(get('a'))['eigen']
    expect(run(['--set', '--id', 'a', '--stage', 'design']).status).toBe(0)
    expect(run(['--migrate']).status).toBe(0)
    expect(headIn(get('a'))['eigen']).toBe(before)
    expect(headIn(get('b'))).toMatchObject({ schema_version: 3, eigen: before })
  })
})
