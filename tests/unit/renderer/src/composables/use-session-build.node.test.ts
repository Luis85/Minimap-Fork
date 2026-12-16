import { describe, expect, it } from 'vitest'
import { shallowRef } from 'vue'
import { useSessionBuild } from '@src/renderer/src/composables/use-session-build'
import type { Build } from '@src/renderer/src/sessions/start-steps'

describe('useSessionBuild: Aufbau einer Session im Terminal (technik/249)', () => {
  it('zeigt das Terminal ohne Aufbau, sonst erst mit dem letzten Schritt', () => {
    const build = shallowRef<Build>()
    const { shown, restartBlocked } = useSessionBuild(() => build.value)
    expect(shown.value).toBe(true)
    build.value = { steps: [{ state: 'running' }], startedAt: 0, fresh: true } as unknown as Build
    expect(shown.value).toBe(false)
    expect(restartBlocked.value).toBeUndefined()
    build.value = { steps: [], startedAt: 0, fresh: false, restartBlocked: true } as unknown as Build
    expect(shown.value).toBe(true)
    expect(restartBlocked.value).toBe(true)
  })
})
