/** Zahlenschreibweisen in Textfeldern über die echten PR-Skripte lesen und schreiben (E307, E335). */
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { parseRecordFile } from '@scripts/lib/pr-record.mjs'
import { parseRecord } from '@src/shared/pull-request-record'
import { fieldText, textFields } from '../shared/numbered-head.testutil'

const script = join(process.cwd(), '.claude/skills/claim-pr/pr-record.mjs')
const id = 'pr-x-1234567'
const text = `---\nschema_version: 3\nid: ${id}\ntitle: Titel\nstage: design\nbranch: 0042\nbase: main\ngithub: null\n---\n\n# Titel\n\nBeschreibung\n`
const pull = {
  number: 7,
  id: 'remote-id',
  url: 'https://github.com/o/r/pull/7',
  title: 'Neuer Titel',
  headRefName: '0042',
  baseRefName: 'main',
  state: 'OPEN',
  isDraft: false,
  author: { login: 'kim' },
  body: 'Beschreibung'
}
let dir = ''
let folder = ''
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'minimap-pr-ziffern-'))
  folder = join(dir, '.minimap', 'pull-requests')
  mkdirSync(folder, { recursive: true })
})
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))
const run = (args: string[], input?: unknown) =>
  spawnSync(process.execPath, [script, ...args, '--dir', dir], { encoding: 'utf8', input: JSON.stringify(input) })
const put = (source = text, name = id) => writeFileSync(join(folder, `${name}.md`), source)
const get = (name = id) => readFileSync(join(folder, `${name}.md`), 'utf8')

it.each([
  ['0042', '42'],
  ['1.10', '1.1'],
  ['1234e5', '123400000']
])('findet beim Abgleich die eine Akte für %s und lässt die für %s daneben stehen', (branch, similar) => {
  const other = text.replaceAll(id, 'pr-anders').replace('branch: 0042', `branch: ${similar}`)
  put(other, 'pr-anders')
  put(text.replace('branch: 0042', `branch: ${branch}`))
  expect(run(['--sync'], { ...pull, headRefName: branch })).toMatchObject({ status: 0, stderr: '' })
  expect(readdirSync(folder).sort()).toEqual(['pr-anders.md', `${id}.md`])
  expect(get('pr-anders')).toBe(other)
  expect(parseRecord(get())?.item).toMatchObject({ branch, platform: { number: 7 } })
})

it.each(['0042', '12345678901234567890', '1.10', '1234e5', '0x2A', '+5', '1e-3', '.inf', '-0', '.NaN', '1e999'])(
  'schreibt %s in einem Textfeld als Text',
  (digits) => {
    put(text.replace('title: Titel', `title: ${digits}`))
    expect(run(['--set', '--id', id, '--stage', 'in-review'])).toMatchObject({ status: 0 })
    expect(parseRecord(get())?.item).toMatchObject({ title: digits, branch: '0042', stage: 'in-review' })
  }
)

it('liest Zuweisungen und Blockerverweise aus Ziffern und benutzt sie bei Änderungen', () => {
  put(
    text.replace(
      'github: null',
      `assignees: [5, 0042]\ncollaborators: [0009]\nclaim: {status: claimed, pending_assignees: [0007]}\nblocked_by: [{ref: 0012, eigen: 1.10}]\ngithub: null`
    )
  )
  expect(run(['--set', '--id', id, '--stage', 'in-review'])).toMatchObject({ status: 0 })
  const record = parseRecord(get())
  expect(record?.item).toMatchObject({ assignees: ['5', '0042'], contributors: ['0009'], blockers: ['0012'] })
  expect(record?.claim?.pending_assignees).toEqual(['0007'])
  expect(get()).toContain('eigen: 1.10')
  expect(run(['--set', '--id', id, '--unblock', '0012'])).toMatchObject({ status: 0 })
  expect(parseRecord(get())?.item.blockers).toEqual([])
})

it.each(['!!float 1.10', '!!float 1234e5', '!!int 0x2A', '!!int +5', '!!float 1e-3', '!!float .inf', '!!int -0'])(
  'nennt Feld und Datei bei title: %s',
  (value) => {
    const source = text.replace('title: Titel', `title: ${value}`)
    put(source)
    const result = run(['--set', '--id', id, '--stage', 'in-review'])
    expect(result).toMatchObject({ status: 1 })
    expect(result.stderr).toContain(`${id}.md: Im Feld title steht eine Zahl`)
    expect(result.stderr).not.toContain('TypeError')
    expect(get()).toBe(source)
  }
)

it('sperrt bei einem Schaden nur den eindeutig lesbaren Ziffernbranch', () => {
  const source = text.replace('title: Titel', 'title: !!float 1.10')
  put(source)
  const same = run(['--sync'], pull)
  expect(same.status).toBe(1)
  expect(same.stderr).toContain('für den Branch 0042 entsteht keine zweite Akte')
  expect(run(['--new', '--branch', '0042', '--title', 'Neu']).status).toBe(1)
  expect(readdirSync(folder)).toEqual([`${id}.md`])
  expect(run(['--sync'], { ...pull, headRefName: 'anders' }).status).toBe(0)
  expect(readdirSync(folder)).toHaveLength(2)
  expect(get()).toBe(source)
})

it('behält beim Heben einer Fassung 1 Ziffern in Textfeldern und die numerische GitHub-Nummer', () => {
  put(
    `---\nschema_version: 1\nnumber: 0007\ntitle: 0042\nhead: 0008\nbase: main\nclaim: {worktree: 0012}\nurl: ${pull.url}\nstate: open\ndraft: false\nauthor: kim\n---\n\n# 0042\n\nText\n`,
    '7-alt'
  )
  expect(run(['--migrate']).status).toBe(0)
  const name = readdirSync(folder)[0]!.slice(0, -3)
  expect(name).toMatch(/^pr-0008-/)
  const saved = get(name)
  expect(saved).toContain('number: 0007')
  expect(parseRecord(saved)).toMatchObject({ item: { title: '0042', branch: '0008' }, head: { worktree: '0012' } })
  expect(run(['--migrate']).status).toBe(0)
  expect(get(name)).toBe(saved)
})

const fields = text.replace(
  'github: null',
  [
    'worktree: null',
    'arbeitsstand: null',
    'created_at: null',
    'assignees: []',
    'collaborators: []',
    'claim:',
    '  status: open',
    'blocked_by: []',
    'github: null'
  ].join('\n')
)

describe.each(['0042', '1.10', '1234e5'])('bekanntes Textfeld mit %s', (value) => {
  it.each(textFields(value))(
    'liest eine Zahl in %s, setzt die Stufe und schreibt einen echten Textwert',
    (field, from, to) => {
      const name = field === 'id' ? value : id
      put(fields.replace(from, to), name)
      for (const stage of ['in-review', 'design']) {
        expect(run(['--set', '--id', name, '--stage', stage])).toMatchObject({ status: 0, stderr: '' })
        expect(fieldText(get(name), field)).toBe(value)
      }
    }
  )
})

it.each(textFields('!!float 1.10'))(
  'lässt die Akte mit einer ausdrücklich gesetzten Gleitkommazahl in %s unverändert',
  (field, from, to) => {
    const source = fields.replace(from, to)
    put(source)
    const result = run(['--set', '--id', id, '--stage', 'in-review'])
    expect(result.status).toBe(1)
    expect(result.stderr).toContain(`${id}.md: Im Feld ${field} steht eine Zahl`)
    expect(get()).toBe(source)
  }
)

it.each([
  ['0042', 'Neuer Titel'],
  ['42', '42']
])('erkennt die alte Überschrift %s beim Abgleich eines Zifferntitels', (heading, expected) => {
  const source = text.replace('title: Titel', 'title: 0042').replace('# Titel', `# ${heading}`)
  put(source)
  expect(run(['--sync'], pull).status).toBe(0)
  expect(get()).toMatch(new RegExp(`^# ${expected}$`, 'm'))
})

it('erkennt die ID 1.10 in der Markierung trotz eines anderen Branchs', () => {
  const name = '1.10'
  const other = text.replace(id, '1.1').replace('branch: 0042', 'branch: alt')
  put(other, '1.1')
  put(text.replace(id, name), name)
  const source = { ...pull, headRefName: 'neu', body: 'Text\n\n<!-- minimap-pr: 1.10 -->' }
  expect(run(['--sync'], source)).toMatchObject({ status: 0, stderr: '' })
  expect(readdirSync(folder).sort()).toEqual(['1.1.md', '1.10.md'])
  expect(get('1.1')).toBe(other)
  expect(parseRecordFile(get(name))?.meta).toMatchObject({ id: name, github: { number: 7 } })
})

it('erkennt die ID 1.10 in der Markierung beim Heben der Fassung 1', () => {
  put(
    `---\nschema_version: 1\nnumber: 7\ntitle: Titel\nhead: x\nbase: main\nurl: ${pull.url}\nstate: open\ndraft: false\n---\n\n# Titel\n\n<!-- minimap-pr: 1.10 -->\n`,
    '7-alt'
  )
  expect(run(['--migrate']).status).toBe(0)
  expect(readdirSync(folder)).toEqual(['1.10.md'])
  expect(parseRecordFile(get('1.10'))?.meta.id).toBe('1.10')
})

it.each(['1234e5', '12345678901234567890'])('liest zusätzliche Textfelder mit Grund %s ohne Rundung', (reason) => {
  const line = `assignees: [kim]\nclaim: {status: claimed, since: 1.10}\nblocked_by: [{ref: "#7", reason: ${reason}, since: 1e-3}]`
  put(text.replace('github: null', `${line}\nupdated_at: 0042\ngithub: null`))
  const known = { claim: { since: '1.10' }, blocked_by: [{ reason, since: '1e-3' }] }
  expect.soft(parseRecordFile(get())?.meta).toMatchObject({ ...known, updated_at: '0042' })
  expect(run(['--set', '--id', id, '--stage', 'in-review'])).toMatchObject({ status: 0, stderr: '' })
  expect(parseRecordFile(get())?.meta).toMatchObject(known)
})
