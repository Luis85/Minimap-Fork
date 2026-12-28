/**
 * Über Tickets entscheiden (workflow-board/86): Nur der Mensch am Fenster nimmt ab, gibt zurück, setzt die Marken und
 * schaltet die unabhängige Prüfung. Fenster und Operation gehen zum selben Handler und hinterlassen dasselbe.
 */
import { describe, expect, it, vi } from 'vitest'
import { createAgentApiGate, type RecognizedCaller } from '@src/main/agent-api'
import { boardDecisionHandlers } from '@src/main/agent-api/board/decision-handlers'
import type { ReviewSources } from '@src/main/workflow'
import * as decisions from '@src/shared/agent-api/operations/decide-about-tickets'
import { AGENT_API_REASONS } from '@src/shared/agent-api/define-operation'
import { workflow } from '@src/shared/contract/workflow'
import type { IndependentState, IndependentSwitch } from '@src/shared/workflow/independent-review'
import { sid } from '@tests/fakes/session-id'
import { codex, ownAgent } from '@tests/support/agent-api-example'
import { decisionExamples } from '@tests/support/decision-examples'
import { withoutWorktrees } from '@tests/support/reviewed-ticket'
import { DONE, NEW_ID, notesOf, REVIEWED_PATH, reviewedWorld, type ReviewedWorld } from '@tests/support/reviewed-world'

const operations = Object.values(decisions)
const SPEC = '.scratch/beta/spec.md'
const report = {
  ...{ sessionId: sid('00000000-0000-4000-8000-000000000001'), revision: 'c'.repeat(64), observations: ['Farbe'] },
  ...{ unchecked: [], verdict: { date: '2026-12-15', verdict: 'accept' as const, reason: 'Blau' } }
}
const complete: IndependentState = { enabled: true, state: 'complete', head: 'b'.repeat(40), report }

async function setup(review: Partial<ReviewSources> = {}) {
  const set = vi.fn((_root: string, on: boolean): IndependentSwitch => ({ enabled: on }))
  const automaticReview = { read: async () => complete, set }
  const world = await reviewedWorld({ review: { ...withoutWorktrees(), automaticReview, ...review } })
  const at = () => ({ ticket: DONE, revision: world.revision(DONE) })
  const ask = (input: object, action: object = { kind: 'accept' }) =>
    world.window('board.decide-ticket', { ...at(), notes: [], action, ...input })
  return { world, set, at, ask }
}
const decideInWindow = (world: ReviewedWorld, action: 'accept' | 'return') =>
  world.ask(workflow.decide, {
    ...{ path: DONE as never, hash: world.revision(DONE), notes: [] },
    action: action === 'accept' ? { kind: action } : { kind: action, task: 'Beheben', selected: [] }
  })

describe('Wer', () => {
  it('Agent, eigener Lauf, Client, Gerät, Erweiterung und CLI erreichen keine, auch nicht mit „Steuern“', async () => {
    const { world, set, at } = await setup()
    const { environment, services } = world
    const phone = { id: 'telefon', control: true, start: true }
    const gate = createAgentApiGate({
      operations,
      handlers: boardDecisionHandlers({ services }) as never,
      access: { check: () => ({ ok: true, level: 'control' }), peek: () => ({ ok: true, level: 'control' }) },
      devices: { recognize: () => phone, onChange: () => () => {} },
      contributed: {
        ...{ operations: [], handlerFor: () => undefined, instructionsFor: () => [] },
        // Die Erweiterung nennt jede unter `calls`.
        callsOf: () => operations.map(({ id }) => id),
        onChange: () => ({ dispose() {} })
      },
      isOpen: () => true
    })
    const device = gate.forDevice('telefon', {
      ...{ session: () => environment, project: () => environment, hasWindow: () => true }
    })
    const run = { provider: 'claude', workdir: environment, runId: 'lauf' } as const
    const callers: RecognizedCaller[] = [
      { ...codex, environment },
      { ...ownAgent, environment },
      { ...ownAgent, environment, run } as RecognizedCaller
    ]
    const before = world.contents()
    const inputs: Record<string, object> = decisionExamples(at())
    expect(Object.keys(inputs)).toEqual(expect.arrayContaining(operations.map(({ id }) => id)))
    for (const { id } of operations) {
      const input = inputs[id]!
      for (const caller of callers) {
        expect(await gate.answer({ operation: id, caller, input }), id).toEqual({ reason: 'human-only' })
        expect(gate.available(caller)).toEqual([])
      }
      expect(await gate.forExtension('uhr').call(id, input, { environment }), id).toEqual({ reason: 'human-only' })
      expect(await device.call(id, input), id).toEqual({
        reason: 'no-access'
      })
      expect(await world.cli(id, input), id).toEqual({ reason: 'human-only' })
    }
    expect(world.contents()).toEqual(before)
    expect(set).not.toHaveBeenCalled()
  })
})

describe('Abnehmen und zurückgeben', () => {
  it.each(['accept', 'return'] as const)('%s: Fenster und Operation hinterlassen dieselbe Datei', async (kind) => {
    const [byWindow, byGate] = [await setup(), await setup()]
    const shown = await decideInWindow(byWindow.world, kind)
    const told = await byGate.ask({}, kind === 'accept' ? { kind } : { kind, task: 'Beheben', selected: [] })
    const status = kind === 'accept' ? 'resolved' : 'ready-for-agent'
    expect(shown).toMatchObject({ write: { kind: 'saved', ticket: { path: DONE, status } }, handedOff: true })
    expect(told).toEqual({ ticket: DONE, status, revision: byGate.world.revision(DONE), handedOff: true })
    if (kind === 'accept') expect(byGate.world.contents()).toEqual(byWindow.world.contents())
    else for (const { world } of [byWindow, byGate]) expect(world.text(DONE)).toContain('— Beheben')
  })

  it('jede Ablehnung hat ihren Grund, und die Datei bleibt', async () => {
    const { world, ask } = await setup()
    const before = world.contents()
    const reviewed = { ticket: REVIEWED_PATH, revision: world.revision(REVIEWED_PATH) }
    expect(await ask({ revision: 'alt' })).toEqual({ reason: 'revision-changed' })
    expect(await ask({ notes: [{ id: NEW_ID, version: 1 }] })).toEqual({ reason: 'review-changed' })
    // An diesem Ticket ist eine Notiz offen, die der Aufruf nicht nennt.
    expect(await ask(reviewed)).toEqual({ reason: 'review-changed' })
    const notes = (await notesOf(world)).map(({ id, version }) => ({ id, version }))
    expect(await ask({ ...reviewed, notes })).toEqual({ reason: 'not-in-review' })
    expect(await ask({ ticket: `./${DONE}` })).toEqual({ reason: 'outside-scope' })
    expect(await ask({ ticket: '.scratch/gamma/issues/99-weg.md' })).toEqual({ reason: 'not-found' })
    expect(await ask({ review: { worktree: '/tree', head: 'a'.repeat(40) } })).toEqual({ reason: 'code-changed' })
    expect(world.contents()).toEqual(before)
    expect(await ask({})).toMatchObject({ status: 'resolved' })
    expect(await ask({})).toEqual({ reason: 'ticket-closed' })
  })

  it('das Fenster behält seine Worte dafür', async () => {
    const { world } = await setup({ reviewBusy: () => true })
    const base = { path: DONE as never, hash: world.revision(DONE), notes: [], action: { kind: 'accept' as const } }
    const said = (more: object) => world.ask(workflow.decide, { ...base, ...more })
    const handedOff = false
    // Eine laufende Prüfung hält die Abnahme auf, eine Rückgabe nicht.
    expect(await said({})).toEqual({ write: { kind: 'refused', reason: 'gone' }, handedOff })
    const back = { kind: 'return' as const, task: 'Neu', selected: [] }
    expect(await said({ action: back, hash: 'alt' })).toMatchObject({
      ...{ write: { kind: 'changed', ticket: { path: DONE } }, handedOff }
    })
    const review = { worktree: '/tree', head: 'a'.repeat(40) }
    expect(await said({ action: back, review })).toEqual({
      ...{ write: { kind: 'refused', reason: 'gone' }, handedOff, revisionChanged: true }
    })
    expect(await said({ action: back })).toMatchObject({ write: { kind: 'saved' }, handedOff: true })
  })
})

it('übernimmt nur das aktuelle Urteil der unabhängigen Prüfung, einmal, und das Ticket bleibt offen', async () => {
  const { world, at } = await setup()
  const adopt = (more: object = {}) =>
    world.window('board.adopt-independent-review', {
      ...{ ...at(), session: report.sessionId, reviewed: report.revision, ...more }
    })
  expect(await adopt({ reviewed: 'alt' })).toEqual({ reason: 'review-changed' })
  expect(await adopt()).toEqual({ ticket: DONE, status: 'ready-for-agent', revision: world.revision(DONE) })
  expect(world.text(DONE)).toContain('- 2026-12-15, Review: abnehmen — Blau')
  expect(await adopt()).toEqual({ reason: 'review-changed' })
  expect(await adopt({ revision: 'alt' })).toEqual({ reason: 'revision-changed' })
})

describe('Marken', () => {
  it.each(['autopilot', 'fastlane'] as const)('%s: Fenster und Operation schreiben dieselbe Zeile', async (mark) => {
    const [{ world: byWindow }, { world: byGate }] = [await setup(), await setup()]
    const [entry, operation] =
      mark === 'autopilot'
        ? ([workflow.setFeatureAutopilot, 'board.set-feature-autopilot'] as const)
        : ([workflow.setFeatureFastlane, 'board.set-feature-fastlane'] as const)
    for (const on of [true, false]) {
      const input = { [mark]: on, features: ['beta', 'fehlt', '../raus'] }
      expect(await byWindow.ask(entry, input as never)).toEqual([
        { feature: 'beta', result: { kind: 'saved' } },
        { feature: 'fehlt', result: { kind: 'refused', reason: 'gone' } },
        { feature: '../raus', result: { kind: 'refused', reason: 'outside' } }
      ])
      expect(await byGate.window(operation, input)).toEqual({
        features: [
          { feature: 'beta', revision: byGate.revision(SPEC) },
          { feature: 'fehlt', reason: 'not-found' },
          { feature: '../raus', reason: 'outside-scope' }
        ]
      })
      expect(byGate.text(SPEC)?.includes(`${mark}: true`)).toBe(on)
      expect(byGate.contents()).toEqual(byWindow.contents())
    }
    const before = byWindow.contents()
    expect(await byWindow.ask(entry, { [mark]: true, features: [] } as never)).toEqual([])
    expect(byWindow.contents()).toEqual(before)
  })

  it('der Autopilot nimmt auch ein Epic, Fastlane nicht; beides zugleich oder keins ist ungültig', async () => {
    const { world } = await setup()
    const named = { epic: 'welt', features: [{ feature: 'beta', revision: world.revision(SPEC) }] }
    expect(await world.window('board.assign-epic', named)).not.toHaveProperty('reason')
    expect(await world.window('board.set-feature-autopilot', { autopilot: true, epic: 'welt' })).toEqual({
      features: [{ feature: 'beta', revision: world.revision(SPEC) }]
    })
    expect(await world.ask(workflow.setFeatureAutopilot, { autopilot: false, epic: 'welt' })).toEqual([
      { feature: 'beta', result: { kind: 'saved' } }
    ])
    for (const input of [{}, { epic: 'welt', features: ['beta'] }])
      expect(await world.window('board.set-feature-autopilot', { autopilot: true, ...input })).toMatchObject({
        reason: 'invalid-input'
      })
    expect(await world.window('board.set-feature-fastlane', { fastlane: true, epic: 'welt' })).toMatchObject({
      reason: 'invalid-input'
    })
    expect(world.text(SPEC)).not.toMatch(/autopilot|fastlane/)
  })
})

describe('Der Schalter der unabhängigen Prüfung', () => {
  it('geht am Fenster und an der Operation zum selben Dienst, für den Ordner des Aufrufers', async () => {
    const { world, set } = await setup()
    expect(await world.ask(workflow.setIndependentReview, true)).toEqual({ enabled: true })
    expect(await world.window('board.set-independent-review', { enabled: false })).toEqual({ enabled: false })
    expect(set.mock.calls).toEqual([
      [world.environment, true],
      [world.environment, false]
    ])
  })

  it('sagt, wenn er nicht lesbar ist oder nicht gespeichert wurde', async () => {
    const { world, set } = await setup()
    for (const [reason, told] of [
      ['unreadable', 'switch-unreadable'],
      ['unsaved', 'write-failed']
    ] as const) {
      set.mockReturnValue({ reason })
      expect(await world.ask(workflow.setIndependentReview, true)).toEqual({ reason })
      expect(await world.window('board.set-independent-review', { enabled: true })).toEqual({ reason: told })
    }
  })
})

it('jeder eigene Grund steht in der Beschreibung, und keiner heißt wie ein allgemeiner', () => {
  for (const { id, reasons, description } of operations)
    for (const reason of Object.keys(reasons)) {
      expect(description, id).toContain(`${reason}:`)
      expect(AGENT_API_REASONS as readonly string[]).not.toContain(reason)
    }
})
