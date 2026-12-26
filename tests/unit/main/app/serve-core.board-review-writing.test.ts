/**
 * Zur Prüfung eines Tickets schreiben, gegen den Kern ohne Fenster mit zwei Ordnern (workflow-board/82), gefragt mit der
 * CLI: Jede Operation wirkt nur im Ordner ihres Tokens, auch wenn beide ein gleichnamiges Ticket haben.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonReviews } from '@src/main/adapters/app-data/review-profile'
import { sha256OfText } from '@src/main/adapters/node-hash'
import { createReviewNotes } from '@src/main/workflow'
import { absolutePath } from '@src/shared/brands'
import { NEW_ID, POINT } from '@tests/support/reviewed-world'
import { reviewedTicket } from '@tests/support/reviewed-ticket'
import { run, started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'
import { withReviewInbox } from './serve-core.board-review.testutil'

useComposeFolder()

const TICKET = '.scratch/terminal/issues/20-pruefen.md'
const FRESH = '.scratch/terminal/issues/21-neu.md'
const FRESH_TEXT = '# 21: Neu\n\n**Type:** task\n\n**Status:** ready-for-agent\n'
const READING: [string, object][] = [
  ['point-evidence', {}],
  ['review-notes', {}],
  ['runbook', {}]
]

const contentsOf = (folder: string) =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .toSorted()
    .map((file) => [file, readFileSync(file, 'base64')])

/** Ein Projekt mit einem geprüften Ticket und einer Notiz, die schon übergeben ist. */
function reviewed(name: string) {
  const folder = project()
  const ticket = reviewedTicket(TICKET, name)
  for (const [path, content] of Object.entries({ ...ticket.files, [FRESH]: FRESH_TEXT })) {
    mkdirSync(join(folder, path, '..'), { recursive: true })
    writeFileSync(join(folder, path), content)
  }
  const profile = jsonReviews(createAppData((file) => join(run.folder, file)))
  const root = absolutePath(folder)
  ticket.save(profile, root)
  const notes = createReviewNotes(profile)
  const note = { kind: 'note', revision: 'r1', anchor: { kind: 'ticket' }, text: name } as const
  notes.change(root, TICKET, { kind: 'create', id: NEW_ID, note }, 'human')
  notes.change(root, TICKET, { kind: 'handoff', targets: [{ id: NEW_ID, version: 1 }] }, 'human')
  return { folder, scope: ticket.scope, revision: sha256OfText(String(ticket.files[TICKET])) }
}

it('jedes Schreiben wirkt nur im eigenen Ordner, ohne ein Fenster', async () => {
  const [own, foreign] = [reviewed('Eins'), reviewed('Zweites')]
  const { ask } = await serveFolders([own.folder, foreign.folder], { over: withReviewInbox() })
  const said = async (verb: string, input: object, folder = own.folder) => {
    // Der Arbeitsordner ist der fremde: Es zählt der Ordner des Tokens.
    const answer = await ask(folder, ['board', verb, JSON.stringify({ ticket: TICKET, ...input })], foreign.folder)
    expect(answer, `${verb} ${answer.reason}`).toMatchObject({ ok: true })
    return answer.result
  }
  const readAll = async (folder: string) => Promise.all(READING.map(([verb, input]) => said(verb, input, folder)))
  const before = [contentsOf(foreign.folder), await readAll(foreign.folder)]
  const scope = { ...own.scope, ticket: TICKET }

  await said('write-point-text', { ...POINT, text: 'Geschrieben' })
  const asset = await said('add-point-asset', { ...POINT, name: 'a.log', data: 'T0s=' })
  expect(readFileSync(join(own.folder, '.scratch/terminal/issues', String(asset['src'])), 'utf8')).toBe('OK')
  expect(await said('point-evidence', {})).toMatchObject({ entries: [{ text: 'Geschrieben', files: { length: 3 } }] })
  await said('remove-point-asset', { ...POINT, id: asset['id'] })
  expect(await said('point-evidence', {})).toMatchObject({ entries: [{ files: { length: 2 } }] })

  // Über Zusatzänderungen entscheidet nur der Mensch am Fenster (E318); lesen geht.
  const choice = { ...scope, path: 'x.ts', source: 'open', stamp: 'd'.repeat(64), decision: 'object' }
  const refused = await ask(own.folder, ['board', 'choose-extra', JSON.stringify(choice)])
  expect(refused).toMatchObject({ reason: 'human-only' })
  expect(await said('extra-choices', scope)).toMatchObject({ choices: { length: 1 } })
  const other = await ask(foreign.folder, ['board', 'extra-choices', JSON.stringify(scope)])
  expect(other.result).toMatchObject({ choices: { length: 1 } })

  const { version } = await said('runbook', {})
  const saved = await said('save-runbook', { version, steps: [] })
  expect(await said('runbook', {})).toEqual({ steps: [], version: saved['version'] })

  const target = async (step: number) => ({ targets: [{ id: NEW_ID, version: step }] })
  expect(await said('begin-review-notes', await target(2))).toMatchObject({ notes: [{ status: 'inProgress' }] })
  expect(await said('correct-review-notes', await target(3))).toMatchObject({ notes: [{ status: 'ready' }] })

  const begun = { ticket: FRESH, revision: sha256OfText(FRESH_TEXT) }
  expect(await said('begin-assignment', begun)).toEqual({ recorded: true })
  expect(await said('assignment', { ticket: FRESH }, foreign.folder)).toMatchObject({ original: null })

  const bug = { ticketRevision: own.revision, requestId: NEW_ID, title: 'Leer', actual: 'A', expected: '', steps: '' }
  const { pointId, revision, anchorKey } = POINT
  const made = await said('report-bug', { ...bug, pointId, revision, anchorKey, pointTitle: 'Eins' })
  expect(readFileSync(join(own.folder, String(made['ticket'])), 'utf8')).toContain('Leer')

  expect([contentsOf(foreign.folder), await readAll(foreign.folder)]).toEqual(before)
  expect(started.order).not.toContain('fenster.start')
}, 30_000)

it('Notizen des Menschen und eine fremde Rücknahme gelingen keiner CLI', async () => {
  const { folder } = reviewed('Eins')
  const { ask } = await serveFolders([folder], { over: withReviewInbox() })
  const reasonOf = async (verb: string, input: object) =>
    (await ask(folder, ['board', verb, JSON.stringify(input)])).reason
  const targets = [{ id: NEW_ID, version: 2 }]
  for (const verb of ['hand-off-review-notes', 'confirm-review-notes', 'reopen-confirmed-notes'])
    expect(await reasonOf(verb, { ticket: TICKET, targets }), verb).toMatch(/^(human-only|unknown-operation)$/)
  expect(await reasonOf('undo-quick-acceptance', { token: NEW_ID })).toBe('expired')
}, 20_000)
