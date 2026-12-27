/**
 * Tickets ändern und anlegen gegen den Kern ohne Fenster mit zwei Ordnern (workflow-board/72), gefragt mit der CLI:
 * Jede Operation schreibt nur im Ordner ihres Tokens, auch wenn der andere dasselbe Ticket hat.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { sha256OfText } from '@src/main/adapters/node-hash'
import { started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

const TICKET = '.scratch/terminal/issues/20-aendern.md'
const TEXT = '# 20: Ändern\n\n**Status:** ready-for-agent\n\n## Abnahmekriterien\n\n- [ ] a\n'

/** Ein Projekt mit einem Ticket, das alles mitmacht. */
function changeable(): string {
  const folder = project()
  writeFileSync(join(folder, TICKET), TEXT)
  return folder
}

/** Jede Datei eines Ordners mit ihrem Inhalt. */
const contentsOf = (folder: string) =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .toSorted()
    .map((file) => [file, readFileSync(file, 'base64')])

const plan = { kind: 'standard', expectation: 'Ist da', reference: { kind: 'manual' } }
/** Eine Folge, in der jede Änderung gilt: Verb, Felder und was danach in der Datei steht. */
const STEPS: [string, object, string][] = [
  ['check-criterion', { index: 0, label: 'a', checked: true }, '- [x] a'],
  ['plan-criterion', { index: 0, label: 'a', plan }, 'Prüfung: standard'],
  ['add-criterion', { label: 'b' }, '- [ ] b'],
  ['remove-criterion', { index: 1, label: 'b' }, '- [x] a'],
  ['add-reference', { path: 'docs/neu.md' }, 'docs/neu.md'],
  ['remove-reference', { path: 'docs/neu.md' }, 'references'],
  ['link-session', { session: 's1', column: 'build' }, 'stage: build'],
  ['unlink-session', { sessions: ['s1'] }, 'stage: build'],
  ['resolve-ticket', {}, 'resolved'],
  ['reopen-ticket', {}, '**Status:** ready-for-agent'],
  ['archive-ticket', {}, 'archived'],
  ['restore-ticket', {}, '**Status:** ready-for-agent']
]

it('jede Änderung wirkt ohne Fenster und nur im eigenen Ordner; ein alter Stand schreibt nichts', async () => {
  const [folder, foreign] = [changeable(), changeable()]
  const { ask } = await serveFolders([folder, foreign])
  const before = contentsOf(foreign)
  const text = () => readFileSync(join(folder, TICKET), 'utf8')
  let revision = sha256OfText(TEXT)
  for (const [verb, more, written] of STEPS) {
    const input = JSON.stringify({ ticket: TICKET, revision, ...more })
    const said = await ask(folder, ['board', verb, input], foreign)
    expect(said, verb).toMatchObject({ ok: true, result: { ticket: TICKET, revision: sha256OfText(text()) } })
    expect(text(), verb).toContain(written)
    const after = text()
    if (said.result['revision'] !== revision)
      expect((await ask(folder, ['board', verb, input])).reason, verb).toBe('revision-changed')
    expect(text()).toBe(after)
    revision = String(said.result['revision'])
  }
  expect(contentsOf(foreign)).toEqual(before)
  // „wontfix“ entscheidet nur der Mensch am Fenster.
  const status = JSON.stringify({ ticket: TICKET, revision, status: 'wontfix' })
  expect(await ask(folder, ['board', 'set-status', status])).toMatchObject({ ok: false })
  expect(text()).not.toContain('wontfix')
  expect(started.order).not.toContain('fenster.start')
}, 20_000)

it('mit „Sehen“ ändert und legt niemand etwas an', async () => {
  const folder = changeable()
  const before = contentsOf(folder)
  const { ask } = await serveFolders([folder], { level: 'see' })
  const at = { ticket: TICKET, revision: sha256OfText(TEXT) }
  for (const [verb, more] of STEPS)
    expect((await ask(folder, ['board', verb, JSON.stringify({ ...at, ...more })])).reason, verb).toBe('access-pending')
  const loose = JSON.stringify({ feature: null, title: 'Neu', type: 'task', description: '' })
  expect((await ask(folder, ['board', 'create-ticket', loose])).reason).toBe('access-pending')
  expect(contentsOf(folder)).toEqual(before)
}, 20_000)

it('legt ohne Fenster einen Bug mit Bild und Tickets ohne Feature an; --feature bleibt einfacher Text', async () => {
  const [folder, foreign] = [project(), project()]
  const { ask } = await serveFolders([folder, foreign])
  const before = contentsOf(foreign)
  mkdirSync(join(folder, '.scratch/null'))
  writeFileSync(join(folder, '.scratch/null/spec.md'), '# Null\n')
  const flags = ['--title', 'Neu', '--type', 'task', '--description', 'Etwas']
  const named = (feature: string) => ask(folder, ['board', 'create-ticket', '--feature', feature, ...flags])
  expect(await named('terminal')).toMatchObject({ ok: true, result: { feature: 'terminal', number: '13' } })
  // Auch das Wort `null` ist ein Name; ohne Feature geht es nur mit der Eingabe als JSON.
  expect(await named('null')).toMatchObject({ ok: true, result: { feature: 'null' } })
  const loose = JSON.stringify({ feature: null, title: 'Lose', type: 'task', description: 'Etwas' })
  const made = await Promise.all([1, 2, 3].map(() => ask(folder, ['board', 'create-ticket', loose])))
  expect(made.map(({ result }) => result['feature'])).toEqual(Array(3).fill('ohne-feature'))
  expect(made.map(({ result }) => result['number']).toSorted()).toEqual(['01', '02', '03'])
  const image = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13])
  const bug = {
    ...{ feature: 'terminal', title: 'Leer', type: 'bug', description: 'Leer' },
    bug: { actual: 'Leer', expected: 'Voll', steps: '' },
    images: [{ type: 'image/png', data: image.toString('base64') }]
  }
  expect(await ask(folder, ['board', 'create-ticket', JSON.stringify(bug)])).toMatchObject({ ok: true })
  expect(readFileSync(join(folder, '.scratch/terminal/issues/assets/14-leer-1.png')).equals(image)).toBe(true)
  expect(contentsOf(foreign)).toEqual(before)
}, 20_000)
