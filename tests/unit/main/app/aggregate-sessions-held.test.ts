/**
 * Ein ausgefallenes Claude neben einem anderen Anbieter hält den Kern (agenten-zugriff/33, M2-19): die echte
 * Zusammenführung der Anbieter, die echte Statusabfrage und die echte Prüfung. Gemini antwortet auch ohne sein Programm
 * mit einer leeren Liste und ist in der App immer dabei.
 */
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { aggregateSessionProviders } from '@src/main/app/aggregate-sessions'
import { coreHeld } from '@src/main/quit'
import type { AgentSessions } from '@src/main/ports/agent-provider'
import type { LocatedSession } from '@src/main/ports/agent-session-data'
import { FIRST_ACCOUNT } from '@src/shared/accounts/account'
import { absolutePath } from '@src/shared/brands'
import type { ListedAgent } from '@src/shared/sessions/provider-io'
import { fakePage } from '@tests/fakes/connection'
import { sid } from '@tests/fakes/session-id'
import { sessionsWithFakes, type EnvironmentPage } from '@tests/fakes/sessions'

const path = absolutePath(resolve('/projekte/nordlicht'))
const running = sid('0d9f7d1e-4b1c-4c53-9a53-2f0f6b8f7a11')
const failure = { ok: false, failure: { kind: 'cli-failed', message: 'claude antwortet nicht' } } as const

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

/** `transcripts`: Was im Ordner liegt; `answers`: ob `claude agents` von Anfang an antwortet. */
function setup({ transcripts = [], answers = true }: { transcripts?: LocatedSession[]; answers?: boolean } = {}) {
  const state = { answers }
  // Wie `claude agents` sie nennt; ohne kurze ID stünde eine ohne Transkript nicht in der Liste.
  const agent = {
    ...{ sessionId: running, attachId: 'a1b2c3d4', name: 'Laufend', kind: 'background', status: 'busy' },
    ...{ cwd: path, startedAt: Date.now() }
  } as unknown as ListedAgent
  const claude = {
    listAgents: async () => (state.answers ? { ok: true, value: [agent] } : failure),
    listSessions: async () => ({ ok: true, value: transcripts }),
    metadata: {}
  } as unknown as AgentSessions
  const gemini = { ...claude, listAgents: async () => ({ ok: true as const, value: [] }) }
  const merged = aggregateSessionProviders(claude, [{ sessions: gemini }])
  const page = { ...fakePage(1), isClosed: () => false }
  const pages = [{ environment: { path, name: 'nordlicht' }, page } as unknown as EnvironmentPage]
  // Wie `account-sessions.ts`: Ein Konto hat, wen `claude agents` schon einmal nannte.
  const accountOf = (id: string) => (id === running ? FIRST_ACCOUNT.id : undefined)
  const { sessions, listAgents } = sessionsWithFakes(
    () => pages,
    async () => transcripts,
    { accountOf }
  )
  const listing: (options?: Parameters<AgentSessions['listAgents']>[0]) => Promise<ListedAgent[]> = async (options) => {
    const result = await merged.listAgents(options)
    if (!result.ok) throw new Error(result.failure.message)
    return result.value
  }
  listAgents.mockImplementation(listing as never)
  const { by } = coreHeld({
    sessions,
    terminals: { anyStopping: () => false, isDirectTerminal: () => false, shellPrograms: async () => [] },
    nativeSessions: { runningCount: () => 0, outstanding: () => false, flushHistory: () => false },
    contributions: { running: () => 0 },
    workflowJobs: () => 0,
    claude: { chosen: () => false, missing: async () => false },
    claudeOn: () => true,
    environmentOpen: () => pages.length > 0,
    unsaved: async () => false,
    hasOpenWindow: () => false,
    log: { error: vi.fn() }
  } as unknown as Parameters<typeof coreHeld>[0])
  sessions.watchStatus()
  return { by, state, sessions, merged }
}

const transcriptOf = (
  sessionId: LocatedSession['sessionId'],
  providerId?: LocatedSession['providerId']
): LocatedSession => ({
  ...{ sessionId, cwd: path, summary: 'Alt', lastModified: 1 },
  ...(providerId && { providerId })
})

describe('Claude fällt aus, ein anderer Anbieter antwortet', () => {
  it.each([
    ['ohne Transkript', []],
    ['mit Transkript', [transcriptOf(running)]]
  ])('eine laufende Session %s hält den Kern durchgehend, bis Claude wieder antwortet', async (_case, transcripts) => {
    const { by, state, sessions } = setup({ transcripts })
    await vi.advanceTimersByTimeAsync(5_000)
    expect(await by()).toBe('session-running')
    state.answers = false
    for (let waited = 0; waited < 90; waited += 3) {
      await vi.advanceTimersByTimeAsync(3_000)
      expect(['session-running', 'not-checked'], `nach ${waited} s`).toContain(await by())
    }
    expect(await by()).toBe('not-checked')
    state.answers = true
    await vi.advanceTimersByTimeAsync(120_000)
    expect(await by()).toBe('session-running')
    sessions.dispose()
  })

  it('antwortete Claude noch nie, hält nur eine Session von Claude, keine von Gemini', async () => {
    for (const [transcripts, reason] of [
      [[], undefined],
      [[transcriptOf(sid('g1'), 'gemini')], undefined],
      [[transcriptOf(sid('c1'))], 'not-checked']
    ] as const) {
      const { by, sessions } = setup({ transcripts: [...transcripts], answers: false })
      await vi.advanceTimersByTimeAsync(60_000)
      expect(await by()).toBe(reason)
      sessions.dispose()
    }
  })

  it('nennt das Konto dem Zuhörer; ohne Zuhörer bleibt die Liste der übrigen', async () => {
    const { merged, sessions } = setup({ answers: false })
    const onUnreadAccount = vi.fn()
    expect(await merged.listAgents({ onUnreadAccount })).toEqual({ ok: true, value: [] })
    expect(onUnreadAccount.mock.calls).toEqual([[FIRST_ACCOUNT.id]])
    expect(await merged.listAgents()).toEqual({ ok: true, value: [] })
    sessions.dispose()
  })
})
