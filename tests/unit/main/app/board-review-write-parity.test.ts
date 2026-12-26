/**
 * Ein Handler, zwei Wege, für alles, was zur Prüfung eines Tickets geschrieben wird (workflow-board/82): wer etwas darf,
 * die Prüfnotizen mit ihrem Autor und die Entscheidungen zu Zusatzänderungen. Was als Datei im Projekt steht, prüft
 * `board-review-files-parity.test.ts`.
 */
import type * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import { workflow } from '@src/shared/contract/workflow'
import type { ReviewNote } from '@src/shared/workflow/review-notes'
import { codex, ownAgent } from '@tests/support/agent-api-example'
import {
  evidenceOf,
  FRESH,
  NEW_ID,
  notesOf,
  POINT,
  REVIEWED,
  REVIEWED_PATH,
  reviewedWorld,
  worldPair,
  type ReviewedWorld
} from '@tests/support/reviewed-world'
import { gateOfBoard } from '@tests/support/window-operations'

const NOTE = { kind: 'note' as const, revision: 'r1', anchor: { kind: 'ticket' as const }, text: 'Neu' }

/** Je Operation eine gültige Eingabe an der geprüften Welt. */
const INPUTS: Record<string, object> = {
  'board.undo-quick-acceptance': { token: NEW_ID },
  'board.report-bug': {
    ...{ ticket: REVIEWED_PATH, ticketRevision: 'a', requestId: NEW_ID, pointId: 'p', pointTitle: 'P', revision: 'r1' },
    ...{ anchorKey: 'a', title: 'T', actual: 'A', expected: '', steps: '' }
  },
  'board.write-point-text': { ticket: REVIEWED_PATH, ...POINT, text: 'Neu' },
  'board.add-point-asset': { ticket: REVIEWED_PATH, ...POINT, name: 'a.log', data: 'T0s=' },
  'board.remove-point-asset': { ticket: REVIEWED_PATH, ...POINT, id: NEW_ID },
  'board.choose-extra': {
    ...REVIEWED.scope,
    ...{ path: 'x.ts', source: 'open', stamp: 'd'.repeat(64), decision: 'accept' }
  },
  'board.save-runbook': { ticket: REVIEWED_PATH, version: 'alt', steps: [] },
  'board.begin-assignment': { ticket: FRESH, revision: 'a' },
  'board.begin-review-notes': { ticket: REVIEWED_PATH, targets: [{ id: NEW_ID, version: 1 }] },
  'board.correct-review-notes': { ticket: REVIEWED_PATH, targets: [{ id: NEW_ID, version: 1 }] },
  'board.add-review-note': { ticket: REVIEWED_PATH, note: NOTE },
  'board.edit-review-note': { ticket: REVIEWED_PATH, id: NEW_ID, version: 1, text: 'a' },
  'board.publish-review-note': { ticket: REVIEWED_PATH, id: NEW_ID, version: 1, as: 'note' },
  'board.withdraw-objection': { ticket: REVIEWED_PATH, id: NEW_ID, version: 1 },
  'board.remove-review-note': { ticket: REVIEWED_PATH, id: NEW_ID, version: 1 },
  'board.hand-off-review-notes': { ticket: REVIEWED_PATH, targets: [{ id: NEW_ID, version: 1 }] },
  'board.confirm-review-notes': { ticket: REVIEWED_PATH, targets: [{ id: NEW_ID, version: 1 }] },
  'board.reopen-confirmed-notes': { ticket: REVIEWED_PATH, targets: [{ id: NEW_ID, version: 1 }] }
}

describe('Zugriff', () => {
  const operations = KERNEL_OPERATIONS.filter(({ useCase }) => useCase === 'write-the-review')

  it('jede Operation ist hier genannt', () => {
    expect(Object.keys(INPUTS)).toEqual(operations.map(({ id }) => id))
  })

  it.each(operations.map((one) => [one.id, 'callers' in one] as const))(
    '%s: unter „Steuern“ läuft nichts (nur der Mensch: %s)',
    async (operation, human) => {
      const world = await reviewedWorld({ level: 'see' })
      const before = [world.contents(), await evidenceOf(world), await notesOf(world)]
      const input = INPUTS[operation]!
      expect(await world.cli(operation, input)).toEqual({ reason: human ? 'human-only' : 'access-pending' })
      const gate = gateOfBoard(world.services)
      if (human)
        for (const caller of [codex, ownAgent])
          expect(
            await gate.answer({ operation, caller: { ...caller, environment: world.environment }, input })
          ).toEqual({ reason: 'human-only' })
      expect([world.contents(), await evidenceOf(world), await notesOf(world)]).toEqual(before)
    }
  )
})

describe('Prüfnotizen', () => {
  const targetOf = async (world: ReviewedWorld) => {
    const { id, version } = (await notesOf(world))[0]!
    return { id, version }
  }
  const ask = (
    world: ReviewedWorld,
    change: v.InferInput<typeof workflow.changeReviewNotes.input>['change'],
    path = REVIEWED_PATH
  ) => world.ask(workflow.changeReviewNotes, { path, change })

  it('jede Art geht im Fenster wie vorher; begonnen und behoben meldet auch die CLI', async () => {
    const [byWindow, byCli] = await worldPair()
    for (const world of [byWindow, byCli]) {
      expect(await ask(world, { kind: 'handoff', targets: [await targetOf(world)] })).toMatchObject({
        notes: [{ status: 'handedOff', version: 2 }]
      })
    }
    for (const [kind, operation, status] of [
      ['begin', 'board.begin-review-notes', 'inProgress'],
      ['correct', 'board.correct-review-notes', 'ready']
    ] as const) {
      expect(await ask(byWindow, { kind, targets: [await targetOf(byWindow)] })).toMatchObject({ notes: [{ status }] })
      const target = await targetOf(byCli)
      expect(await byCli.cli(operation, { ticket: REVIEWED_PATH, targets: [target] })).toEqual({
        notes: [{ id: target.id, version: target.version + 1, kind: 'note', status }]
      })
      const same = ({ id: _id, ...rest }: ReviewNote) => rest
      expect((await notesOf(byCli)).map(same)).toEqual((await notesOf(byWindow)).map(same))
    }
    expect(await ask(byWindow, { kind: 'confirm', targets: [await targetOf(byWindow)] })).toMatchObject({
      notes: [{ status: 'done' }]
    })
    expect(await ask(byWindow, { kind: 'undoConfirm', targets: [await targetOf(byWindow)] })).toMatchObject({
      notes: [{ status: 'ready' }]
    })
    expect(await ask(byWindow, { kind: 'edit', ...(await targetOf(byWindow)), text: 'Neu' })).toMatchObject({
      notes: [{ status: 'open', text: 'Neu' }]
    })
    expect(await ask(byWindow, { kind: 'remove', ...(await targetOf(byWindow)) })).toMatchObject({ notes: [] })
    const drafted = await ask(byWindow, { kind: 'create', id: NEW_ID, note: { ...NOTE, kind: 'draft' } })
    expect(drafted).toMatchObject({ notes: [{ id: NEW_ID, kind: 'draft' }] })
    expect(await ask(byWindow, { kind: 'publish', id: NEW_ID, version: 1, as: 'objection' })).toMatchObject({
      notes: [{ kind: 'objection' }]
    })
    expect(await ask(byWindow, { kind: 'withdraw', id: NEW_ID, version: 2 })).toMatchObject({
      notes: [{ kind: 'note' }]
    })
  })

  it('den Autor setzt der Aufrufer: am Dienst selbst bleibt ein Agent bei „begonnen“ und „behoben“', async () => {
    const world = await reviewedWorld()
    const { signal } = new AbortController()
    const change = (caller: object, kind: 'create' | 'handoff') =>
      world.services.use('reviewWriting', { caller: caller as never, environment: world.environment }, async (review) =>
        kind === 'create'
          ? review.changeNotes(REVIEWED_PATH, { kind, note: NOTE }, { signal })
          : review.changeNotes(REVIEWED_PATH, { kind, targets: [await targetOf(world)] }, { signal })
      )
    for (const caller of [codex, ownAgent, { kind: 'plugin', id: 'uhr' }]) {
      const reply = await change(caller, 'create')
      expect(reply).toEqual({ reason: caller.kind === 'plugin' ? 'extension-off' : 'invalid' })
      expect(await change(caller, 'handoff')).toEqual(reply)
    }
    expect(await notesOf(world)).toHaveLength(1)
    expect(await change({ kind: 'owner' }, 'create')).toMatchObject({ notes: [{}, { text: 'Neu' }] })
  })

  it('eine Eingabe, die einen Autor nennt, ist ungültig', async () => {
    const world = await reviewedWorld()
    const targets = [await targetOf(world)]
    for (const extra of [{ actor: 'human' }, { author: 'human' }])
      expect(await world.cli('board.begin-review-notes', { ticket: REVIEWED_PATH, targets, ...extra })).toEqual({
        reason: 'invalid-input'
      })
    expect(
      await world.window('board.add-review-note', { ticket: REVIEWED_PATH, note: { ...NOTE, author: 'x' } })
    ).toMatchObject({
      reason: 'invalid-input'
    })
  })

  it('zwei Schreiber derselben Fassung: Einer gewinnt; eine Auswahl gelingt ganz oder gar nicht', async () => {
    const world = await reviewedWorld()
    await ask(world, { kind: 'handoff', targets: [await targetOf(world)] })
    const target = await targetOf(world)
    const input = { ticket: REVIEWED_PATH, targets: [target] }
    const answers = await Promise.all([
      world.cli('board.begin-review-notes', input),
      world.cli('board.correct-review-notes', input)
    ])
    expect(answers).toContainEqual({ reason: 'revision-changed' })
    expect(answers.filter((one) => 'notes' in (one as object))).toHaveLength(1)
    const before = await notesOf(world)
    const both = [await targetOf(world), { id: NEW_ID, version: 1 }]
    expect(await world.cli('board.correct-review-notes', { ticket: REVIEWED_PATH, targets: both })).toEqual({
      reason: 'revision-changed'
    })
    expect(await notesOf(world)).toEqual(before)
  })

  it('wartet in der Warteschlange der Prüfung; bricht der Aufrufer dort ab, schreibt niemand', async () => {
    const world = await reviewedWorld()
    let release = () => {}
    const { serially } = world.parts.board.state
    const held = serially(
      `review-documents:${JSON.stringify([world.environment, REVIEWED_PATH])}`,
      () => new Promise<void>((resolve) => (release = resolve))
    )
    const gone = new AbortController()
    const asked = world.services.use(
      'reviewWriting',
      { caller: { kind: 'owner' }, environment: world.environment },
      (review) => review.changeNotes(REVIEWED_PATH, { kind: 'create', note: NOTE }, gone)
    )
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(await notesOf(world)).toHaveLength(1)
    gone.abort()
    release()
    await held
    expect(await asked).toEqual({ reason: 'unavailable' })
    expect(await notesOf(world)).toHaveLength(1)
  })
})

describe('Entscheidung zu Zusatzänderungen', () => {
  const choice = { path: 'x.ts', source: 'open' as const, stamp: 'd'.repeat(64), decision: 'object' as const }

  it('trifft der Mensch am Fenster, ein Einwand steht im Prüfverlauf, und jeder andere liest sie nur (E318)', async () => {
    const world = await reviewedWorld()
    await world.window('board.set-review-history', { enabled: true })
    expect(await world.ask(workflow.chooseExtra, { ...REVIEWED.scope, choice })).toBe(true)
    expect(await world.cli('board.extra-choices', REVIEWED.scope)).toMatchObject({ choices: [{}, choice] })
    expect(await world.cli('board.review-history', {})).toMatchObject({ events: [{ kind: 'objection' }] })
    const accepted = { ...choice, decision: 'accept' as const }
    expect(await world.cli('board.choose-extra', { ...REVIEWED.scope, ...accepted })).toEqual({ reason: 'human-only' })
    expect(await world.cli('board.extra-choices', REVIEWED.scope)).toMatchObject({ choices: [{}, choice] })
    const cleared = { ...choice, decision: 'clear' as const }
    expect(await world.ask(workflow.chooseExtra, { ...REVIEWED.scope, choice: cleared })).toBe(true)
    expect(await world.cli('board.extra-choices', REVIEWED.scope)).toMatchObject({ choices: { length: 1 } })
  })

  it('zu keinem Ticket dieses Boards und ohne Speichern gibt es keine', async () => {
    const world = await reviewedWorld()
    const at = { ...REVIEWED.scope, ticket: '/anderswo/issues/01-a.md' }
    expect(await world.window('board.choose-extra', { ...at, ...choice })).toEqual({ reason: 'invalid' })
    world.parts.reviewProfile.extras.choose = () => false
    const input = { ...REVIEWED.scope, ...choice }
    expect(await world.window('board.choose-extra', input)).toEqual({ reason: 'write-failed' })
    expect(await world.ask(workflow.chooseExtra, { ...REVIEWED.scope, choice })).toBe(false)
  })
})
