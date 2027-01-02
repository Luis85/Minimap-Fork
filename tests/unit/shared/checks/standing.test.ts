/** Wann ein Check beim Pull Request als bestanden zählt (checks/06): nur für diesen Commit und diese Fassung. */
import { describe, expect, it } from 'vitest'
import { shortVersion } from '@src/shared/checks/measurements'
import type { CheckDefinition } from '@src/shared/checks/model'
import { standings, type CheckEvidence } from '@src/shared/checks/standing'
import { checkWorkflows } from '@src/shared/checks/workflows'
import { passed } from '@src/shared/pr-checks'

const HEAD = 'a'.repeat(40)
const OLD = 'b'.repeat(40)
const script = (name: string, over: Partial<CheckDefinition> = {}): CheckDefinition => ({
  ...{ name, title: name, on: [], required: false, run: `${name}.mjs`, timeoutMs: 1 },
  ...over
})
const compiled = (...checks: CheckDefinition[]) =>
  checkWorkflows(checks, new Map([['lint.mjs', 'x']]), (text) => String(text.length).padStart(20, '0') + text)
const [lint] = compiled(script('lint', { required: true }))
const VERSION = shortVersion(lint!.definition.version)
const ran = (over: Partial<CheckEvidence> = {}): CheckEvidence => ({
  ...{ run: 'lauf', check: 'lint', startedAt: 1, durationMs: 5, state: 'passed', commit: HEAD, version: VERSION },
  ...{ own: true, ...over }
})
const of = (...runs: CheckEvidence[]) => standings([lint!], runs, HEAD)[0]!

describe('standings', () => {
  it('bestanden ist nur ein Lauf für genau diesen Commit in genau dieser Fassung', () => {
    expect(of(ran())).toMatchObject({ state: 'passed', run: 'lauf', commit: HEAD, durationMs: 5 })
    expect(passed([of(ran())])).toBe(true)
    for (const [over, because] of [
      [{ commit: OLD }, 'commit'],
      [{ version: 'andere' }, 'definition'],
      [{ version: undefined }, 'definition'],
      [{ uncommitted: true }, 'uncommitted']
    ] as const) {
      expect(of(ran(over))).toMatchObject({ state: 'stale', because })
      expect(passed([of(ran(over))])).toBe(false)
    }
  })

  it('es zählt der jüngste, der zählen kann; ein späterer Lauf mit Änderungen daneben verdeckt ihn nicht', () => {
    expect(of(ran(), ran({ run: 'neu', startedAt: 2, state: 'failed' })).state).toBe('failed')
    expect(of(ran(), ran({ run: 'neu', startedAt: 2, state: 'running' })).state).toBe('running')
    expect(of(ran(), ran({ run: 'neu', startedAt: 2, state: 'failed', uncommitted: true })).state).toBe('passed')
  })

  it('ein jüngerer Lauf ohne Ergebnis nimmt dem davor seines nicht', () => {
    for (const state of ['cancelled', 'broken'] as const) {
      expect(of(ran(), ran({ run: 'neu', startedAt: 2, state })), state).toMatchObject({ state: 'passed', run: 'lauf' })
      expect(of(ran({ state })).state).toBe(state)
    }
  })

  it('ein Lauf für einen anderen Pull Request heißt nicht veraltet, sondern fehlt', () => {
    expect(of(ran({ commit: OLD, own: false }))).toEqual({
      ...{ name: 'lint', title: 'lint', required: true, state: 'missing' },
      does: { kind: 'run', value: 'lint.mjs' }
    })
    // Derselbe Commit in derselben Fassung zählt, wer immer ihn startete.
    expect(of(ran({ own: false })).state).toBe('passed')
  })

  it('ließen sich die Läufe nicht lesen, ist nichts bestanden', () => {
    expect(standings([lint!], undefined, HEAD)).toMatchObject([{ state: 'unavailable' }])
  })

  it('ein Teil einer Gruppe steht nur daneben, wenn er selbst Pflicht ist oder von selbst startet', () => {
    const all = compiled(
      ...[script('lint'), script('format', { required: true }), script('tests', { on: ['opened'] }), script('links')],
      { ...{ name: 'alles', title: 'Alles', on: [], required: true }, checks: ['lint', 'format', 'tests'] }
    )
    expect(standings(all, [], HEAD).map(({ name }) => name)).toEqual(['format', 'tests', 'links', 'alles'])
  })
})
