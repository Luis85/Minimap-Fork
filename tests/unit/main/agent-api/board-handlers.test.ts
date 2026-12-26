/**
 * Die Handler `board.*` und der Auflöser (agenten-zugriff/54): Sie nehmen die Umgebung aus dem geprüften Ziel, holen ihren
 * Dienst nur über `EnvironmentServices` und kennen kein Fenster.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { boardHandlers } from '@src/main/agent-api/board/handlers'
import type { EnvironmentServices, KernelServices, ServiceTarget } from '@src/main/ports/environment-services'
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

const INPUTS = {
  'board.show': {},
  'board.create-ticket': { feature: 'alpha', title: 'Neu', type: 'task', description: 'Text' },
  'board.move-ticket': { ticket: '.scratch/alpha/issues/01-a.md', revision: 'a'.repeat(64), column: 'build' }
} as const

describe.each(Object.keys(INPUTS) as (keyof typeof INPUTS)[])('%s', (id) => {
  it.each(callers)(
    'fragt den Auflöser für $kind mit der Umgebung des Ziels und reicht seinen Grund weiter',
    async (caller) => {
      const asked: (ServiceTarget & { name: string })[] = []
      const services: EnvironmentServices<Pick<KernelServices, 'board'>> = {
        async use(name, at) {
          asked.push({ name, ...at })
          return { reason: 'environment-not-open' }
        },
        until: () => ({ reason: 'environment-not-open' })
      }
      const handler = boardHandlers({ services })[id]
      const scope = { environment: target, pageIncluded: true }
      const request = { caller, scope, input: INPUTS[id], signal: new AbortController().signal }
      expect(await handler.run(request as never)).toEqual({ reason: 'environment-not-open' })
      expect(asked).toEqual([{ name: 'board', caller, environment: target }])
    }
  )
})

it('kein Handler des Boards kennt Fenster, Verbindung oder deren Bereich', () => {
  const text = readFileSync(join(process.cwd(), 'src/main/agent-api/board/handlers.ts'), 'utf8')
  expect(text).not.toMatch(/window-registry|ports\/connection|connection-scope|WindowRegistry|environmentOf|scopeOf/)
})
