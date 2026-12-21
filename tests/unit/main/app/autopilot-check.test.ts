import { expect, it } from 'vitest'
import { checkStart, trustedProject } from '@src/main/app/autopilot-check'
it.each(['git', 'claude', 'auth', 'trust', 'offline', 'locked'] as const)(
  'lehnt den Start bei %s ab',
  async (problem) => {
    const passes = async () => true
    const checks = { git: passes, claude: passes, auth: passes, trust: passes, offline: passes, locked: passes }
    checks[problem] = async () => false
    expect(await checkStart(checks)).toBe(problem)
    expect(await checkStart({ ...checks, [problem]: passes })).toBeUndefined()
  }
)
it('berücksichtigt nur bestätigtes Vertrauen für den eigenen Ordner', () => {
  const settings = { projects: { '/a': { hasTrustDialogAccepted: true }, '/b': { hasTrustDialogAccepted: 'true' } } }
  expect(trustedProject(settings, ['/a'], 'posix')).toBe(true)
  expect(trustedProject(settings, ['/b'], 'posix')).toBe(false)
  expect(trustedProject(null, ['/a'], 'posix')).toBe(false)
})
