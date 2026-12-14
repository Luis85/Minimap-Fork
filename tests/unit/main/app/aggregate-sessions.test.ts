import { describe, expect, it, vi } from 'vitest'
import { absolutePath, type SessionId } from '@src/shared/brands'
import type { AgentProvider, AgentSessions } from '@src/main/ports/agent-provider'
import type { LocatedSession, TranscriptIndex } from '@src/main/ports/agent-session-data'
import { aggregateSessionProviders } from '@src/main/app/aggregate-sessions'
import { sid } from '@tests/fakes/session-id'

function fakeIndex(
  entries: Partial<Record<SessionId, { history?: string[]; model?: string; mtime?: number }>>
): TranscriptIndex {
  return {
    canReadSingle: async (id) => id in entries,
    summaryOf: async (id) => (entries[id]?.model ? { model: entries[id]!.model } : {}),
    modifiedAt: (id) => entries[id]?.mtime,
    subagentsOf: async () => undefined,
    startedSessionsOf: async () => [],
    launchedFrom: async () => undefined,
    clearedFrom: async () => undefined,
    neighboursOf: () => [],
    historyOf: async (id) =>
      (entries[id]?.history ?? []).map((text) => ({ kind: 'message' as const, role: 'user' as const, text })),
    jobOf: async () => undefined,
    close: vi.fn()
  }
}

function fakeSessions(opts: {
  listed: LocatedSession[]
  agents?: { sessionId: SessionId; status?: string; kind?: string }[]
  index: TranscriptIndex
}): AgentSessions {
  return {
    listAgents: async () => ({ ok: true, value: opts.agents ?? [] }),
    startInBackground: async () => ({ ok: false, failure: { kind: 'cli-failed', message: 'unused' } }),
    resumeInBackground: async () => ({ ok: false, failure: { kind: 'cli-failed', message: 'unused' } }),
    attach: () => ({ ok: false, failure: { kind: 'cli-failed', message: 'unused' } }),
    stop: async () => ({ ok: false, failure: { kind: 'cli-failed', message: 'unused' } }),
    remove: async () => ({ ok: false, failure: { kind: 'cli-failed', message: 'unused' } }),
    listSessions: async () => ({ ok: true, value: opts.listed }),
    historyOf: async (index, ...args) => ({ ok: true, value: await index.historyOf(...args) }),
    probes: {
      probeList: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
      probeAttach: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
      version: async () => '1.0.0'
    },
    metadata: {
      getSessionInfo: async (id) => opts.listed.find((s) => s.sessionId === id),
      renameSession: async () => undefined,
      archiveSession: async () => undefined,
      watchTranscripts: async () => opts.index,
      watchJobs: async () => ({ close: () => {} }),
      watchDesktopArchive: async () => ({ isArchived: () => false, close: () => {} }),
      readHostApp: async () => undefined,
      startedSessionId: async () => undefined,
      liveJobAttachId: async () => undefined
    }
  }
}

describe('aggregateSessionProviders', () => {
  it('führt Claude- und Gemini-Sessions, aktive Agents und Transkript-Verläufe parallel zusammen', async () => {
    const claudeId = sid('claude-1')
    const geminiId = sid('gemini-1')
    const cwd = absolutePath('/repo')

    const primaryIndex = fakeIndex({
      [claudeId]: { history: ['Hallo Claude'], model: 'claude-sonnet-5-5', mtime: 100 }
    })
    const geminiIndex = fakeIndex({
      [geminiId]: { history: ['Hallo Gemini'], model: 'gemini-4-neon-high', mtime: 200 }
    })

    const primary = fakeSessions({
      listed: [{ sessionId: claudeId, providerId: 'claude', cwd, summary: 'Claude', lastModified: 100 }],
      agents: [{ sessionId: claudeId, kind: 'background', status: 'busy' }],
      index: primaryIndex
    })
    const gemini: AgentProvider = {
      id: 'gemini',
      authStatus: async () => 'signed-in',
      sessions: fakeSessions({
        listed: [{ sessionId: geminiId, providerId: 'gemini', cwd, summary: 'Gemini', lastModified: 200 }],
        agents: [{ sessionId: geminiId, kind: 'interactive', status: 'waiting' }],
        index: geminiIndex
      })
    }

    const merged = aggregateSessionProviders(primary, [gemini])

    const listed = await merged.listSessions()
    expect(listed.ok).toBe(true)
    if (listed.ok)
      expect(listed.value.map((s) => [s.sessionId, s.providerId])).toEqual([
        [geminiId, 'gemini'],
        [claudeId, 'claude']
      ])

    const agents = await merged.listAgents()
    expect(agents.ok).toBe(true)
    if (agents.ok) expect(agents.value.map((a) => a.sessionId)).toEqual([claudeId, geminiId])

    expect((await merged.metadata.getSessionInfo(geminiId))?.providerId).toBe('gemini')

    const watched = await merged.metadata.watchTranscripts(() => {})
    expect(await watched.canReadSingle(geminiId)).toBe(true)
    expect(await watched.summaryOf(geminiId)).toEqual({ model: 'gemini-4-neon-high' })
    expect(watched.modifiedAt(geminiId)).toBe(200)
    expect(await watched.historyOf(geminiId)).toEqual([{ kind: 'message', role: 'user', text: 'Hallo Gemini' }])
    expect(await watched.historyOf(claudeId)).toEqual([{ kind: 'message', role: 'user', text: 'Hallo Claude' }])

    watched.close()
    expect(primaryIndex.close).toHaveBeenCalledOnce()
    expect(geminiIndex.close).toHaveBeenCalledOnce()
  })
})
