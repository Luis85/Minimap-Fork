/**
 * Features und Epics schreiben gegen den Kern ohne Fenster mit zwei Ordnern (workflow-board/80), gefragt mit der CLI: Jede
 * Operation schreibt nur im Ordner ihres Tokens, startet keine Session, und wer dem Board folgt, erfährt es auch dann,
 * wenn der Ordner der Tickets erst dabei entsteht.
 */
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { sha256OfText } from '@src/main/adapters/node-hash'
import { parts, run, started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

/** Jede Datei eines Ordners mit ihrem Inhalt. */
const contentsOf = (folder: string) =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .toSorted()
    .map((file) => [file, readFileSync(file, 'base64')])

const texts = { title: 'Neu', description: 'Etwas Neues.' }
/** Eine Folge, in der jede Änderung gilt: Verb, Felder über dem Stand davor und was danach in `spec.md` steht. */
const STEPS: [string, (revision: string) => object, string][] = [
  ['create-feature', () => ({ feature: 'neu', ...texts, firstTicket: true }), 'Etwas Neues.'],
  ['edit-feature', (revision) => ({ feature: 'neu', revision, ...texts, title: 'Anders' }), '# Anders'],
  ['link-feature-session', () => ({ feature: 'neu', session: 's1' }), '"s1"'],
  ['unlink-feature-session', () => ({ feature: 'neu', sessions: ['s1'] }), '# Anders'],
  ['sunset-feature', () => ({ feature: 'neu', reason: 'Ersetzt' }), 'sunset'],
  ['revive-feature', () => ({ feature: 'neu', restoreTickets: true }), '# Anders']
]

it('jede Operation wirkt ohne Fenster und nur im eigenen Ordner; keine startet eine Session', async () => {
  const [folder, foreign] = [project(), project()]
  const terminals = parts().pty()
  const { ask } = await serveFolders([folder, foreign], { over: { pty: () => terminals } })
  const before = contentsOf(foreign)
  const text = () => readFileSync(join(folder, '.scratch/neu/spec.md'), 'utf8')
  let revision = ''
  for (const [verb, inputOf, written] of STEPS) {
    const said = await ask(folder, ['board', verb, JSON.stringify(inputOf(revision))], foreign)
    expect(said, verb).toMatchObject({ ok: true, result: { feature: 'neu', revision: sha256OfText(text()) } })
    expect(text(), verb).toContain(written)
    revision = String(said.result['revision'])
  }
  expect(readFileSync(join(folder, '.scratch/neu/issues/01-erstes-konzept.md'), 'utf8')).toContain('needs-triage')
  const features = [{ feature: 'neu', revision }]
  const assigned = await ask(folder, ['board', 'assign-epic', JSON.stringify({ epic: 'welt', features })])
  expect(assigned).toMatchObject({ result: { features: [{ feature: 'neu', revision: sha256OfText(text()) }] } })
  expect(text()).toContain('epic: "welt"')
  const linked = contentsOf(folder)
  expect(await ask(folder, ['board', 'link-epic-session', '--epic', 'welt', '--session', 's1'])).toMatchObject({
    ok: true
  })
  // Nur im Profil: Kein Pfad des Projekts ist anders.
  expect(contentsOf(folder)).toEqual(linked)
  expect(contentsOf(foreign)).toEqual(before)
  // Im Register der Sessions, wohin die früheren Verzeichnisse umgezogen sind (sessions/70).
  const register = JSON.parse(readFileSync(join(run.folder, 'session-register.json'), 'utf8')) as { links: object }
  expect(register.links).toMatchObject({ 'epic-sessions.json': { [folder]: { welt: ['s1'] } } })
  expect(started.order).not.toContain('fenster.start')
  expect(terminals.spawn).not.toHaveBeenCalled()
}, 20_000)

it('mit „Sehen“ legt niemand etwas an und ändert nichts', async () => {
  const folder = project()
  const before = contentsOf(folder)
  const { ask } = await serveFolders([folder], { level: 'see' })
  for (const [verb, inputOf] of STEPS)
    expect((await ask(folder, ['board', verb, JSON.stringify(inputOf(''))])).reason, verb).toBe('access-pending')
  expect(contentsOf(folder)).toEqual(before)
}, 20_000)

it('ein Feature in einem neuen Basisordner erscheint im Strom des Boards, ohne Fenster', async () => {
  const folder = project()
  rmSync(join(folder, '.scratch'), { recursive: true })
  const { ask, follow } = await serveFolders([folder])
  const board = follow(folder, ['board', 'watch'])
  expect(await board.next(1)).toMatchObject({ result: { snapshot: { problem: 'missing', features: [] } } })
  const input = JSON.stringify({ feature: 'neu', ...texts, firstTicket: true })
  expect(await ask(folder, ['board', 'create-feature', input])).toMatchObject({
    ok: true,
    result: { folder: '.scratch/neu', ticket: '.scratch/neu/issues/01-erstes-konzept.md' }
  })
  // Der Wächter kann schon den leeren Ordner melden; das Feature steht dann erst in der nächsten Änderung.
  await vi.waitFor(() => expect(JSON.stringify(board.lines.slice(1))).toContain('.scratch/neu'), { timeout: 5_000 })
  await board.stop()
  expect(existsSync(join(folder, '.scratch/neu/spec.md'))).toBe(true)
}, 20_000)
