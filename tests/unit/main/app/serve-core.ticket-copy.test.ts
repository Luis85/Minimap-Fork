/**
 * Pfad einer Ticketdatei und Assistent der Workflows gegen den Kern ohne Fenster mit zwei Ordnern (workflow-board/83),
 * gefragt mit der CLI: Jede Antwort gehört zum Ordner des Tokens, ein Lauf fragt niemanden, und was ein Fenster braucht,
 * ist `no-window`.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import type { AppParts } from '@src/main/app/app-parts'
import { DRAFT_QUESTION, draftReply, fakeAssistant } from '@tests/fakes/assistant-runtime'
import { parts, started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

const TICKET = '.scratch/terminal/issues/20-eigen.md'

/** Der Anbieter des Kerns mit diesem Modell; Konten, Richtlinie und Leasing bleiben die echten. */
function withModel(turns: ReturnType<typeof fakeAssistant>['turns']): Partial<AppParts> {
  const { logged } = parts()
  return {
    logged: vi.fn(() => {
      const real = logged()
      return { ...real, agentProvider: { ...real.agentProvider, turns } }
    })
  }
}

it('nennt je Ordner die geltende Datei, und Zeigen geht ohne Fenster nicht', async () => {
  const folders = [project(), project()]
  for (const folder of folders) {
    mkdirSync(join(folder, TICKET, '..'), { recursive: true })
    writeFileSync(join(folder, TICKET), '# 20: Eigen\n')
  }
  const { ask } = await serveFolders(folders)
  for (const folder of folders) {
    const said = (verb: string, input: object) => ask(folder, ['board', verb, JSON.stringify(input)], folders[0])
    expect((await said('ticket-copy', { ticket: TICKET })).result).toEqual({
      ...{ worktree: null, file: join(folder, TICKET) }
    })
    expect(await said('ticket-copy', { ticket: '.scratch/terminal/issues/99-fehlt.md' })).toMatchObject({
      ...{ ok: false, reason: 'not-found' }
    })
    expect(await said('show-ticket-copy', { ticket: TICKET, slot: 'p1' })).toMatchObject({
      ...{ ok: false, reason: 'no-window' }
    })
  }
}, 20_000)

it('der Assistent läuft ohne Fenster und Dialog im Ordner des Tokens', async () => {
  const [folder, foreign] = [project(), project()]
  mkdirSync(join(folder, '.claude/skills/review'), { recursive: true })
  writeFileSync(join(folder, '.claude/skills/review/SKILL.md'), '# Review\n')
  const model = fakeAssistant(draftReply())
  const { ask } = await serveFolders([folder, foreign], { over: withModel(model.turns) })
  const question = ['workflows', 'ask-assistant', JSON.stringify(DRAFT_QUESTION)]
  expect(await ask(folder, question)).toMatchObject({
    result: { changes: [{ change: { skill: 'review' }, unresolved: [] }] }
  })
  // Den Skill gibt es nur im ersten Ordner.
  expect(await ask(foreign, question)).toMatchObject({ result: { changes: [{ unresolved: ['review'] }] } })
  expect(model.runs.map(({ cwd }) => cwd)).toEqual([folder, foreign])
  expect(started.order).not.toContain('fenster.start')
}, 20_000)
