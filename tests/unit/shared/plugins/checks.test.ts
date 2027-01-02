/** Die Daten der Kern-Erweiterung Checks (checks/04) und was die Runtime von ihr wissen darf. */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import { corePlugins } from '@src/shared/plugins'
import { checksPlugin } from '@src/shared/plugins/checks'
import { checkOperations } from '@src/shared/plugins/checks/operations'

it('jede Operation steht im Katalog; Starten und Abbrechen verlangen „Steuern“', () => {
  expect(corePlugins.map(({ id }) => id)).toContain('checks')
  const listed = AGENT_OPERATIONS.filter(({ id }) => id.startsWith('checks.'))
  expect(listed).toEqual([...checkOperations])
  const levels = Object.fromEntries(checkOperations.map(({ id, access }) => [id, access]))
  expect(levels).toEqual({
    ...{ 'checks.list': 'see', 'checks.inspect': 'see', 'checks.results': 'see', 'checks.metrics': 'see' },
    ...{ 'checks.source': 'see', 'checks.save': 'control', 'checks.remove': 'control' },
    ...{ 'checks.link': 'control', 'checks.coverage': 'see' },
    ...{ 'checks.run': 'control', 'checks.cancel': 'control' }
  })
})

it('sie ruft nur, was es gibt, und nichts, was nur der Mensch darf', () => {
  for (const call of checksPlugin.calls ?? []) {
    const operation = AGENT_OPERATIONS.find(({ id }) => id === call)
    expect(operation, call).toBeDefined()
    expect(operation, call).not.toHaveProperty('callers', 'human')
  }
})

it('die Runtime importiert nichts von den Checks und kennt ihre Kennung nicht (ADR 0068)', () => {
  const sources = ['src/main/workflows', 'src/shared/workflows'].flatMap((folder) =>
    readdirSync(folder, { recursive: true, encoding: 'utf8' })
      .filter((name) => name.endsWith('.ts'))
      .map((name) => join(folder, name))
  )
  expect(sources.length).toBeGreaterThan(50)
  const known = sources.filter((path) =>
    /['"`/]checks(?:\/|:|['"`])/.test(readFileSync(path, 'utf8').replaceAll(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''))
  )
  expect(known).toEqual([])
})
