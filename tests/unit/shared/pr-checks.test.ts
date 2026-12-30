/** Wann die Checks einer Plattform als bestanden gelten (azure-devops/07), für GitHub und Azure DevOps gleich. */
import { describe, expect, it } from 'vitest'
import {
  allPassed,
  passed,
  platformCheckSchema,
  withRemote,
  type PlatformCheck,
  type ProjectCheck
} from '@src/shared/pr-checks'

const check = (state: PlatformCheck['state']): PlatformCheck => ({ name: 'CI', state })

it('gilt ohne Checks nicht als bestanden, auch wenn keiner anwendbar ist', () => {
  expect(allPassed([])).toBe(false)
  expect(allPassed([check('not-applicable')])).toBe(false)
})
it('gilt nur, wenn alle bestanden sind; nicht Anwendbares zählt nicht mit', () => {
  expect(allPassed([check('passed'), check('not-applicable')])).toBe(true)
  for (const state of platformCheckSchema.entries.state.options)
    if (state !== 'passed' && state !== 'not-applicable') expect(allPassed([check('passed'), check(state)])).toBe(false)
})

describe('Checks, die woanders laufen (checks/19)', () => {
  const ci: ProjectCheck = { name: 'e2e', title: 'E2E', required: true, remote: 'CI / E2E', state: 'unavailable' }
  const lint: ProjectCheck = { name: 'lint', title: 'Lint', required: true, state: 'passed' }
  const named = (...states: PlatformCheck['state'][]) => states.map((state) => ({ name: 'CI / E2E', state }))

  it.each<[string, PlatformCheck['state'][], boolean, ProjectCheck['state']]>([
    ['bestanden', ['passed'], true, 'passed'],
    ['von mehreren gleichen Namens zählt der durchgefallene', ['passed', 'failed'], true, 'failed'],
    ['einer läuft noch', ['passed', 'running'], true, 'running'],
    ['übersprungen ist nicht bestanden', ['passed', 'skipped'], true, 'skipped'],
    ['die Plattform kennt ihn nicht', [], true, 'absent'],
    ['die Liste ist unvollständig', [], false, 'unavailable'],
    ['bestanden, aber die Liste ist unvollständig', ['passed'], false, 'unavailable']
  ])('%s', (_what, states, complete, state) => {
    const checks = withRemote([ci, lint], [{ name: 'CI / Lint', state: 'failed' }, ...named(...states)], complete)
    expect(checks).toEqual([{ ...ci, state }, lint])
    expect(passed(checks)).toBe(state === 'passed')
  })
})
