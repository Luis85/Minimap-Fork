/**
 * Die Handler `board.*` und der Auflöser (agenten-zugriff/54): Sie nehmen die Umgebung aus dem geprüften Ziel, holen ihren
 * Dienst nur über `EnvironmentServices` und kennen kein Fenster.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { boardChangeHandlers } from '@src/main/agent-api/board/change-handlers'
import { boardDecisionHandlers } from '@src/main/agent-api/board/decision-handlers'
import { boardFeatureHandlers } from '@src/main/agent-api/board/feature-handlers'
import { boardHandlers } from '@src/main/agent-api/board/handlers'
import { boardReviewWriteHandlers } from '@src/main/agent-api/board/review-write-handlers'
import { boardSettingsHandlers } from '@src/main/agent-api/board/settings-handlers'
import type { EnvironmentServices, KernelServices, ServiceTarget } from '@src/main/ports/environment-services'
import { workflowDefaults } from '@src/main/workflow/config-store'
import type { Caller } from '@src/shared/agent-api/caller'
import { absolutePath } from '@src/shared/brands'
import { codex, ownAgent } from '@tests/support/agent-api-example'
import { decisionExamples } from '@tests/support/decision-examples'

const target = absolutePath('/projekte/ziel')
const own = absolutePath('/projekte/aufrufer')
type Asked = 'board' | 'boardDecisions' | 'boardFeatures' | 'boardSettings' | 'reviewWriting' | 'quickAcceptance'

const callers: Caller[] = [
  { kind: 'owner', environment: own },
  { ...codex, environment: own },
  { ...ownAgent, environment: own }
]

const AT = { ticket: '.scratch/alpha/issues/01-a.md', revision: 'a'.repeat(64) }
const CRITERION = { ...AT, index: 0, label: 'a' }
const TEMPLATE = { name: 'Neu', description: '', entries: ['ticket'], defaults: [], prompt: 'Text' }
/** Ein Prüfpunkt und eine Notiz (workflow-board/82). */
const NOTE_ID = '4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f77'
const POINT = { pointId: 'criterion:0', revision: 'r1', anchorKey: 'Eins', target: 'point' }
const ONE_NOTE = { ticket: AT.ticket, id: NOTE_ID, version: 1 }
const NOTES = { ticket: AT.ticket, targets: [{ id: NOTE_ID, version: 1 }] }
const INPUTS = {
  'board.show': {},
  'board.create-ticket': { feature: 'alpha', title: 'Neu', type: 'task', description: 'Text' },
  'board.move-ticket': { ...AT, column: 'build' },
  'board.check-criterion': { ...CRITERION, checked: true },
  'board.remove-criterion': CRITERION,
  'board.plan-criterion': { ...CRITERION, plan: null },
  'board.add-criterion': { ...AT, label: 'b' },
  'board.resolve-ticket': AT,
  'board.reopen-ticket': AT,
  'board.archive-ticket': AT,
  'board.restore-ticket': AT,
  'board.add-reference': { ...AT, path: 'a.md' },
  'board.remove-reference': { ...AT, path: 'a.md' },
  'board.link-session': { ...AT, session: 's1' },
  'board.unlink-session': { ...AT, sessions: ['s1'] },
  'board.set-status': { ...AT, status: 'wontfix' },
  'board.create-feature': { feature: 'neu', title: 'Neu', description: 'Neu' },
  'board.edit-feature': { feature: 'alpha', revision: '', title: 'Alpha', description: 'Neu' },
  'board.assign-epic': { epic: 'welt', features: [{ feature: 'alpha', revision: '' }] },
  'board.sunset-feature': { feature: 'alpha' },
  'board.revive-feature': { feature: 'alpha' },
  'board.link-feature-session': { feature: 'alpha', session: 's1' },
  'board.unlink-feature-session': { feature: 'alpha', sessions: ['s1'] },
  'board.link-epic-session': { epic: 'welt', session: 's1' },
  'board.set-review-history': { enabled: true },
  'board.save-config': { config: workflowDefaults('de'), revision: '' },
  'board.store-config-in-repo': {},
  'board.save-template': { id: 'neu', template: TEMPLATE },
  'board.delete-template': { id: 'eigen', revision: 'a' },
  'board.seed-templates': {},
  'board.save-local-template': { id: 'neu', template: TEMPLATE },
  'board.delete-local-template': { id: 'eigen', revision: 'a' },
  'board.seed-local-templates': {},
  'board.undo-quick-acceptance': { token: NOTE_ID },
  'board.report-bug': {
    ...{
      ticket: AT.ticket,
      ticketRevision: 'a',
      requestId: NOTE_ID,
      title: 'Leer',
      actual: 'A',
      expected: '',
      steps: ''
    },
    ...{ pointId: 'p', pointTitle: 'P', revision: 'r1', anchorKey: 'a' }
  },
  'board.write-point-text': { ticket: AT.ticket, ...POINT, text: 'Neu' },
  'board.add-point-asset': { ticket: AT.ticket, ...POINT, name: 'a.log', data: 'T0s=' },
  'board.remove-point-asset': { ticket: AT.ticket, ...POINT, id: NOTE_ID },
  'board.choose-extra': {
    ...{ ticket: AT.ticket, worktree: '/tree', head: 'b', assignment: 'h1', path: 'a.ts', source: 'open' },
    ...{ stamp: 'd'.repeat(64), decision: 'accept' }
  },
  'board.save-runbook': { ticket: AT.ticket, version: 'a', steps: [] },
  'board.begin-assignment': { ticket: AT.ticket, revision: 'a' },
  'board.begin-review-notes': NOTES,
  'board.correct-review-notes': NOTES,
  'board.add-review-note': {
    ...{ ticket: AT.ticket, note: { kind: 'note', revision: 'r1', anchor: { kind: 'ticket' }, text: 'Neu' } }
  },
  'board.edit-review-note': { ...ONE_NOTE, text: 'Neu' },
  'board.publish-review-note': { ...ONE_NOTE, as: 'note' },
  'board.withdraw-objection': ONE_NOTE,
  'board.remove-review-note': ONE_NOTE,
  'board.hand-off-review-notes': NOTES,
  'board.confirm-review-notes': NOTES,
  'board.reopen-confirmed-notes': NOTES,
  ...decisionExamples(AT)
} as const

describe.each(Object.keys(INPUTS) as (keyof typeof INPUTS)[])('%s', (id) => {
  it.each(callers)(
    'fragt den Auflöser für $kind mit der Umgebung des Ziels und reicht seinen Grund weiter',
    async (caller) => {
      const asked: (ServiceTarget & { name: string })[] = []
      const services: EnvironmentServices<Pick<KernelServices, Asked>> = {
        async use(name, at) {
          asked.push({ name, ...at })
          return { reason: 'environment-not-open' }
        },
        until: () => ({ reason: 'environment-not-open' })
      }
      const handler = {
        ...boardHandlers({ services }),
        ...boardChangeHandlers({ services }),
        ...boardFeatureHandlers({ services }),
        ...boardDecisionHandlers({ services }),
        ...boardSettingsHandlers({ services }),
        ...boardReviewWriteHandlers({ services })
      }[id]
      const scope = { environment: target, pageIncluded: true }
      const request = { caller, scope, input: INPUTS[id], signal: new AbortController().signal }
      expect(await handler.run(request as never)).toEqual({ reason: 'environment-not-open' })
      const owners: [Asked, object][] = [
        ['quickAcceptance', { 'board.undo-quick-acceptance': true, 'board.quick-accept-ticket': true }],
        ['boardFeatures', { 'board.set-feature-autopilot': true, 'board.set-feature-fastlane': true }],
        ['boardFeatures', boardFeatureHandlers({ services })],
        ['boardDecisions', boardDecisionHandlers({ services })],
        ['boardSettings', boardSettingsHandlers({ services })],
        ['reviewWriting', boardReviewWriteHandlers({ services })]
      ]
      const name = owners.find(([, handlers]) => Object.hasOwn(handlers, id))?.[0] ?? 'board'
      expect(asked).toEqual([{ name, caller, environment: target }])
    }
  )
})

it.each([
  'handlers.ts',
  'change-handlers.ts',
  'feature-handlers.ts',
  'decision-handlers.ts',
  'settings-handlers.ts',
  'review-write-handlers.ts',
  'ticket-change.ts'
])('%s kennt kein Fenster', (file) => {
  const text = readFileSync(join(process.cwd(), 'src/main/agent-api/board', file), 'utf8')
  expect(text).not.toMatch(/window-registry|ports\/connection|connection-scope|WindowRegistry|environmentOf|scopeOf/)
})
