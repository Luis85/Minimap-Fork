import { describe, expect, it } from 'vitest'
import { DEFAULT_AUTOPILOT, isTriggerColumn, triggerColumn } from '@src/shared/autopilot/config'
import { defaultConfig } from '@src/shared/workflow/config'
import type { WorkflowConfig } from '@src/shared/workflow/model'

const workflow = defaultConfig(
  { inbox: 'Eingang', clarify: 'Klären', ready: 'Bereit', build: 'Bauen', verify: 'Nachprüfen', closed: 'Geschlossen' },
  'P',
  'F',
  'B'
)

const columns = (...ids: string[]): WorkflowConfig['columns'] => ids.map((id) => ({ id, title: id, color: 'slate' }))

describe('Vorgaben des Autopilots', () => {
  it('holt ab Werk aus „Bereit“ und aus allen Features (Q1, Q3)', () => {
    expect(DEFAULT_AUTOPILOT).toEqual({ trigger: 'ready', scope: { kind: 'all' } })
  })
})

describe('Gültige Auslöserspalte (Q35)', () => {
  it('ist eine Spalte links der Zielspalte', () => {
    expect(isTriggerColumn('ready', workflow)).toBe(true)
  })

  it('ist nie die Zielspalte und keine rechts davon', () => {
    expect(isTriggerColumn('build', workflow)).toBe(false)
    expect(isTriggerColumn('verify', workflow)).toBe(false)
    expect(isTriggerColumn('closed', workflow)).toBe(false)
  })

  it('ist keine Spalte von needs-triage oder needs-info', () => {
    expect(isTriggerColumn('inbox', workflow)).toBe(false)
    expect(isTriggerColumn('clarify', workflow)).toBe(false)
  })

  it('ist keine unbekannte Spalte', () => {
    expect(isTriggerColumn('gibt-es-nicht', workflow)).toBe(false)
  })

  it('ist nie die geschlossene Spalte, auch wenn sie links der Zielspalte steht', () => {
    const odd = { ...workflow, columns: columns('inbox', 'clarify', 'closed', 'ready', 'build', 'verify') }
    expect(isTriggerColumn('closed', odd)).toBe(false)
    expect(isTriggerColumn('ready', odd)).toBe(true)
  })

  it('gibt es ohne Zielspalte nicht: Ein abgeholtes Ticket verließe die Auslöserspalte nie', () => {
    expect(isTriggerColumn('ready', { ...workflow, sessionTarget: '' })).toBe(false)
    expect(isTriggerColumn('ready', { ...workflow, sessionTarget: 'weg' })).toBe(false)
  })
})

describe('Welche Auslöserspalte gilt (Q35)', () => {
  it('gilt die eingestellte, wenn sie gültig ist', () => {
    const extra = { ...workflow, columns: columns('inbox', 'clarify', 'ready', 'next', 'build', 'verify', 'closed') }
    expect(triggerColumn('next', extra)).toEqual({ kind: 'set', column: 'next' })
  })

  it('fällt bei einer ungültigen auf die Spalte von ready-for-agent zurück', () => {
    expect(triggerColumn('build', workflow)).toEqual({ kind: 'fallback', column: 'ready' })
    expect(triggerColumn('inbox', workflow)).toEqual({ kind: 'fallback', column: 'ready' })
    expect(triggerColumn('weg', workflow)).toEqual({ kind: 'fallback', column: 'ready' })
  })

  it('nimmt die Spalte, auf die ready-for-agent zeigt, auch wenn sie nicht „ready“ heißt', () => {
    const renamed = {
      ...workflow,
      columns: columns('inbox', 'clarify', 'go', 'build', 'verify', 'closed'),
      mapping: { ...workflow.mapping, 'ready-for-agent': 'go' }
    }
    expect(triggerColumn('build', renamed)).toEqual({ kind: 'fallback', column: 'go' })
  })

  it('fällt auf „ready“ zurück, wenn die Spalte von ready-for-agent selbst nicht taugt', () => {
    const mapped = { ...workflow, mapping: { ...workflow.mapping, 'ready-for-agent': 'build' } }
    expect(triggerColumn('verify', mapped)).toEqual({ kind: 'fallback', column: 'ready' })
  })

  it('gibt keine, wenn auch der Rückfall nicht taugt', () => {
    const mapped = {
      ...workflow,
      columns: columns('inbox', 'clarify', 'build', 'verify', 'closed'),
      mapping: { ...workflow.mapping, 'ready-for-agent': 'build' }
    }
    expect(triggerColumn('build', mapped)).toEqual({ kind: 'none', reason: 'no-fallback' })
  })

  it('gibt ohne Zielspalte keine', () => {
    expect(triggerColumn('ready', { ...workflow, sessionTarget: '' })).toEqual({ kind: 'none', reason: 'no-target' })
    expect(triggerColumn('ready', { ...workflow, sessionTarget: 'weg' })).toEqual({
      kind: 'none',
      reason: 'no-target'
    })
  })
})
