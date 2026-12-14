import { expect, it, vi } from 'vitest'
import { checkedAttachId } from '@src/main/adapters/claude-cli'
import { backgroundWriter, pendingBackground } from '@src/main/sessions/background-writer'
import { watchActivity } from '@src/main/sessions/activity'
import { absolutePath } from '@src/shared/brands'
import { sid } from '@tests/fakes/session-id'

it('übernimmt einen kurz sichtbaren Start bereits bei der Ermittlung der Session-ID', async () => {
  const background = pendingBackground()
  const dispose = vi.fn()
  const cwd = absolutePath('/repo')
  const attachId = checkedAttachId('kurz')
  const sessionId = sid('auftrag')
  const row = { sessionId, attachId, cwd, kind: 'background', status: 'busy' }
  const listAgents = vi.fn(async () => [row]).mockResolvedValueOnce([])
  const watch = watchActivity(
    {
      background,
      cli: { listAgents },
      data: { readHostApp: async () => undefined },
      log: { error: vi.fn(), info: vi.fn() }
    },
    () => true,
    vi.fn(),
    () => false,
    () => false
  )
  try {
    const writer = backgroundWriter({ holdBackground: background.hold }, cwd, { dispose })
    writer.accepted(attachId)
    expect(await watch.sessionIdOf(attachId)).toBe(sessionId)
    writer.dispose()
    expect(watch.activityOf(sessionId).location).toBe('background')
    expect(dispose).toHaveBeenCalledOnce()
  } finally {
    watch.dispose()
  }
})

it('übernimmt einen Start erst in die laufende Übersicht mit passender kurzer ID und passendem Ordner', async () => {
  vi.useFakeTimers()
  const background = pendingBackground()
  const dispose = vi.fn()
  const cwd = absolutePath('/repo')
  const attachId = checkedAttachId('kurz')
  const row = { sessionId: sid('auftrag'), kind: 'background', cwd, attachId, status: 'busy' }
  background.hold({ attachId, cwd, lease: { dispose } })
  const listAgents = vi
    .fn(async () => [row])
    .mockResolvedValueOnce([{ ...row, cwd: absolutePath('/anders') }])
    .mockResolvedValueOnce([row, { ...row, sessionId: sid('zweiter') }])
  const watch = watchActivity(
    {
      background,
      cli: { listAgents },
      data: { readHostApp: async () => undefined },
      log: { error: vi.fn(), info: vi.fn() }
    },
    () => true,
    vi.fn(),
    () => false,
    () => false
  )
  try {
    await vi.advanceTimersByTimeAsync(2000)
    expect(dispose).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(2000)
    expect(dispose).toHaveBeenCalledOnce()
    expect(watch.activityOf(row.sessionId).location).toBe('background')
    await vi.advanceTimersByTimeAsync(2000)
    expect(dispose).toHaveBeenCalledOnce()
  } finally {
    watch.dispose()
    vi.useRealTimers()
  }
})
