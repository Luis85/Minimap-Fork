/**
 * Aggregiert mehrere registrierte `AgentProvider` mit `sessions` zu einer
 * gemeinsamen `AgentSessions`-Sicht: parallele Session-Liste, Aktivitätsabfrage,
 * Transkript-Beobachtung und Verlauf für die Leseansicht.
 *
 * Fehler einzelner Zusatz-Anbieter werden abgefangen, damit der Standardanbieter
 * unabhängig arbeitsfähig bleibt.
 */
import type { AgentProviderId } from '../../shared/agent-provider'
import type { SessionId } from '../../shared/brands'
import { Failed } from '../../shared/failure'
import type { HistoryEntry } from '../../shared/session'
import type { ListedAgent } from '../../shared/sessions/provider-io'
import type { AgentProvider, AgentSessions, SessionListingOptions } from '../ports/agent-provider'
import type { LocatedSession, TranscriptChange, TranscriptIndex, TranscriptSummary } from '../ports/agent-session-data'
import type { SessionPreferences } from '../ports/claude-data'
import type { AgentProviderRegistry } from '../providers'
import { sessionParts } from './session-parts'

function hasSummaryContent(summary: TranscriptSummary): boolean {
  return Object.values(summary).some((value) => value !== undefined)
}

function mergeTranscriptIndexes(primary: TranscriptIndex, extras: readonly TranscriptIndex[]): TranscriptIndex {
  const all = [primary, ...extras]
  return {
    async canReadSingle(sessionId) {
      for (const index of all) {
        if (await index.canReadSingle(sessionId).catch(() => false)) return true
      }
      return false
    },
    async summaryOf(sessionId, options) {
      for (const index of all) {
        const summary = await index.summaryOf(sessionId, options).catch((): TranscriptSummary => ({}))
        if (hasSummaryContent(summary)) return summary
      }
      return {}
    },
    modifiedAt(sessionId) {
      let latest: number | undefined
      for (const index of all) {
        const value = index.modifiedAt(sessionId)
        if (value !== undefined) latest = latest === undefined ? value : Math.max(latest, value)
      }
      return latest
    },
    subagentsOf: (ids) => primary.subagentsOf(ids),
    startedSessionsOf: (ids) => primary.startedSessionsOf(ids),
    launchedFrom: (ids) => primary.launchedFrom(ids),
    clearedFrom: (sessionId) => primary.clearedFrom(sessionId),
    neighboursOf(sessionIds) {
      const seen = new Set<SessionId>()
      for (const index of all) {
        for (const id of index.neighboursOf(sessionIds)) seen.add(id)
      }
      return [...seen]
    },
    async historyOf(sessionId, authorize) {
      const primaryEntries = await primary.historyOf(sessionId, authorize)
      if (primaryEntries.length > 0) return primaryEntries
      for (const index of extras) {
        const entries = await index.historyOf(sessionId, authorize).catch((error: unknown): HistoryEntry[] => {
          if (error instanceof Failed) throw error
          return []
        })
        if (entries.length > 0) return entries
      }
      return primaryEntries
    },
    jobOf: (sessionId) => primary.jobOf(sessionId),
    close() {
      for (const index of all) index.close()
    }
  }
}

export function aggregateSessionProviders(primary: AgentSessions, extras: readonly AgentProvider[]): AgentSessions {
  const additional = extras.flatMap((provider) => (provider.sessions ? [provider.sessions] : []))
  if (!additional.length) return primary

  return {
    ...primary,
    async listAgents(options?: SessionListingOptions) {
      const [primaryResult, ...extraResults] = await Promise.all([
        primary.listAgents(options),
        ...additional.map((sessions) => sessions.listAgents(options).catch(() => undefined))
      ])
      const okExtras = extraResults.filter((extra): extra is { ok: true; value: ListedAgent[] } => extra?.ok === true)
      if (!primaryResult.ok && okExtras.length === 0) return primaryResult
      const combined = primaryResult.ok ? [...primaryResult.value] : []
      for (const extra of okExtras) combined.push(...extra.value)
      return { ok: true, value: combined }
    },
    async listSessions() {
      const [primaryResult, ...extraResults] = await Promise.all([
        primary.listSessions(),
        ...additional.map((sessions) => sessions.listSessions().catch(() => undefined))
      ])
      const okExtras = extraResults.filter(
        (extra): extra is { ok: true; value: LocatedSession[] } => extra?.ok === true
      )
      if (!primaryResult.ok && okExtras.length === 0) return primaryResult
      const byId = new Map<SessionId, LocatedSession>()
      if (primaryResult.ok) {
        for (const session of primaryResult.value) byId.set(session.sessionId, session)
      }
      for (const extra of okExtras) {
        for (const session of extra.value) {
          if (!byId.has(session.sessionId)) byId.set(session.sessionId, session)
        }
      }
      const merged = [...byId.values()].sort(
        (a, b) => b.lastModified - a.lastModified || b.sessionId.localeCompare(a.sessionId)
      )
      return { ok: true, value: merged }
    },
    historyOf: (index, ...args) => primary.historyOf(index, ...args),
    metadata: {
      ...primary.metadata,
      async getSessionInfo(sessionId) {
        const primaryInfo = await primary.metadata.getSessionInfo(sessionId)
        if (primaryInfo) return primaryInfo
        for (const sessions of additional) {
          const found = await sessions.metadata.getSessionInfo(sessionId).catch(() => undefined)
          if (found) return found
        }
        return undefined
      },
      async watchTranscripts(changed: (change?: TranscriptChange) => void) {
        const [primaryIndex, ...extraIndexes] = await Promise.all([
          primary.metadata.watchTranscripts(changed),
          ...additional.map((sessions) => sessions.metadata.watchTranscripts(changed).catch(() => undefined))
        ])
        return mergeTranscriptIndexes(
          primaryIndex,
          extraIndexes.filter((index): index is TranscriptIndex => index !== undefined)
        )
      }
    }
  }
}

/** Verbindet die Session-Teile des Hauptprozesses mit allen registrierten Anbietern. */
export function composeSessionParts(
  primary: AgentProvider & { sessions: AgentSessions },
  agentRegistry: AgentProviderRegistry,
  preferences: SessionPreferences
) {
  const extras = agentRegistry.list().filter((provider) => provider.id !== primary.id)
  const parts = sessionParts(aggregateSessionProviders(primary.sessions, extras), preferences)
  const directTerminalFor = (providerId?: AgentProviderId) =>
    agentRegistry.resolve(providerId)?.sessions?.directTerminal
  const directTerminalOf = async (sessionId: SessionId) => {
    const info = await parts.data.getSessionInfo(sessionId).catch(() => undefined)
    return info?.providerId ? agentRegistry.resolve(info.providerId)?.sessions?.directTerminal : undefined
  }
  return { ...parts, directTerminalFor, directTerminalOf }
}
