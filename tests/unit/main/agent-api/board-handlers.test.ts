/**
 * Die Handler `board.*` und der Auflöser (agenten-zugriff/54): Sie nehmen die Umgebung aus dem geprüften Ziel, holen ihren
 * Dienst nur über `EnvironmentServices` und kennen kein Fenster.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { boardChangeHandlers } from '@src/main/agent-api/board/change-handlers'
import { boardFeatureHandlers } from '@src/main/agent-api/board/feature-handlers'
import { boardHandlers } from '@src/main/agent-api/board/handlers'
import { boardSettingsHandlers } from '@src/main/agent-api/board/settings-handlers'
import type { EnvironmentServices, KernelServices, ServiceTarget } from '@src/main/ports/environment-services'
import { workflowDefaults } from '@src/main/workflow/config-store'
import type { Caller } from '@src/shared/agent-api/caller'
import { absolutePath } from '@src/shared/brands'
import { codex, ownAgent } from '@tests/support/agent-api-example'

const target = absolutePath('/projekte/ziel')
const own = absolutePath('/projekte/aufrufer')
const callers: Caller[] = [
  { kind: 'owner', environment: own },
  { ...codex, environment: own },
  { ...ownAgent, environment: own }
]

const AT = { ticket: '.scratch/alpha/issues/01-a.md', revision: 'a'.repeat(64) }
const CRITERION = { ...AT, index: 0, label: 'a' }
const TEMPLATE = { name: 'Neu', description: '', entries: ['ticket'], defaults: [], prompt: 'Text' }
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
  'board.seed-local-templates': {}
} as const

describe.each(Object.keys(INPUTS) as (keyof typeof INPUTS)[])('%s', (id) => {
  it.each(callers)(
    'fragt den Auflöser für $kind mit der Umgebung des Ziels und reicht seinen Grund weiter',
    async (caller) => {
      const asked: (ServiceTarget & { name: string })[] = []
      const services: EnvironmentServices<Pick<KernelServices, 'board' | 'boardFeatures' | 'boardSettings'>> = {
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
        ...boardSettingsHandlers({ services })
      }[id]
      const scope = { environment: target, pageIncluded: true }
      const request = { caller, scope, input: INPUTS[id], signal: new AbortController().signal }
      expect(await handler.run(request as never)).toEqual({ reason: 'environment-not-open' })
      const name = Object.hasOwn(boardFeatureHandlers({ services }), id)
        ? 'boardFeatures'
        : Object.hasOwn(boardSettingsHandlers({ services }), id)
          ? 'boardSettings'
          : 'board'
      expect(asked).toEqual([{ name, caller, environment: target }])
    }
  )
})

it.each(['handlers.ts', 'change-handlers.ts', 'feature-handlers.ts', 'settings-handlers.ts', 'ticket-change.ts'])(
  '%s kennt kein Fenster',
  (file) => {
    const text = readFileSync(join(process.cwd(), 'src/main/agent-api/board', file), 'utf8')
    expect(text).not.toMatch(/window-registry|ports\/connection|connection-scope|WindowRegistry|environmentOf|scopeOf/)
  }
)
