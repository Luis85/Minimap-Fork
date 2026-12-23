/**
 * Die Sessions im Terminal und im Hintergrund, je Konto (mehrere-konten/04): Ein Start nennt sein Konto (`account`),
 * ohne Angabe gilt das erste. Eine Session, die Minimap in einem weiteren Konto startet, bleibt daran gebunden:
 * Fortsetzen, Anhängen, Wecken, Beenden und Entfernen laufen über den Startdienst dieses Kontos. Ist es nicht mehr
 * eingetragen, lehnen sie ab (`account-missing`); auf das erste Konto fällt nichts zurück.
 *
 * Die Liste nennt aus weiteren Konten nur solche Sessions. Alle übrigen Sessions eines Kontos und seine Transkripte
 * liest erst mehrere-konten/03.
 */
import { FIRST_ACCOUNT } from '../../shared/accounts/account'
import { isFurtherAccount } from '../../shared/accounts/instance'
import { refusalFailure } from '../../shared/cli-calls/refusal'
import type { SessionId } from '../../shared/brands'
import type { ListedAgent } from '../../shared/sessions/provider-io'
import type { AgentSessions, BackgroundTurnControl, SessionResult } from '../ports/agent-provider'
import type { SessionPreferences } from '../ports/claude-data'
import type { AccountBindings } from '../ports/session-origins'
import type { AccountAgent } from './app-parts'

type AgentOf = (account: string) => Pick<AccountAgent, 'sessions' | 'preferences'> | undefined

const missing = () => ({ ok: false, failure: refusalFailure('account-missing') }) as const

/** Welche Session in welchem weiteren Konto läuft: nach ihrer kurzen ID und, sobald bekannt, ihrer vollen. */
function boundAccounts(store: AccountBindings) {
  const known = new Map(store.load())
  return {
    // Ein Job trägt den Anfang der vollen ID als kurze ID; so zählt auch eine noch nie gelistete Session.
    of: (id: string) => known.get(id) ?? known.get(id.slice(0, 8)),
    has: (id: string) => known.has(id),
    accounts: () => new Set(known.values()),
    add(id: string, account: string) {
      if (known.get(id) === account) return
      known.set(id, account)
      store.insert(id, account)
    }
  }
}

export function accountSessions(first: AgentSessions, agentOf: AgentOf, store: AccountBindings): AgentSessions {
  const bound = boundAccounts(store)
  /** Was die letzte Liste des ersten Kontos nannte. */
  let firstIds: ReadonlySet<SessionId> = new Set()
  /** Die Sessions des Kontos; ohne Konto das erste, bei einem entfernten `undefined`. */
  const of = (account: string | undefined) =>
    account && isFurtherAccount(account) ? agentOf(account)?.sessions : first
  const holding = (id: string) => of(bound.of(id))

  async function boundAgents(account: string, options: Parameters<AgentSessions['listAgents']>[0]) {
    const listed = await of(account)
      ?.listAgents(options)
      .catch(() => undefined)
    if (!listed?.ok) return []
    const own = listed.value.filter(
      ({ attachId, sessionId }) => (attachId && bound.has(attachId)) || bound.has(sessionId)
    )
    // Nach `/clear` läuft sie unter neuer ID weiter; auch die gehört dann zum Konto.
    for (const { sessionId } of own) bound.add(sessionId, account)
    return own
  }
  async function firstAgents(options: Parameters<AgentSessions['listAgents']>[0]) {
    const listed = await first.listAgents(options)
    if (listed.ok) firstIds = new Set(listed.value.map(({ sessionId }) => sessionId))
    return listed
  }
  async function listAgents(
    options?: Parameters<AgentSessions['listAgents']>[0]
  ): Promise<SessionResult<ListedAgent[]>> {
    const accounts = [...bound.accounts()]
    if (!accounts.length) return firstAgents(options)
    const [own, ...others] = await Promise.all([
      firstAgents(options),
      ...accounts.map((account) => boundAgents(account, options))
    ])
    return own.ok ? { ok: true, value: [...own.value, ...others.flat()] } : own
  }

  const turns = first.backgroundTurns
  const backgroundTurns: BackgroundTurnControl | undefined = turns && {
    stop: async (attachId, ...rest) =>
      holding(attachId)?.backgroundTurns?.stop(attachId, ...rest) ?? { reason: 'unavailable' },
    resume: async (sessionId, attachId, ...rest) =>
      holding(attachId)?.backgroundTurns?.resume(sessionId, attachId, ...rest) ?? { reason: 'unavailable' }
  }

  return {
    ...first,
    ...(backgroundTurns && { backgroundTurns }),
    listAgents,
    noteStarted(attachId, account) {
      if (account && isFurtherAccount(account)) bound.add(attachId, account)
    },
    accountOf: (sessionId) => bound.of(sessionId) ?? (firstIds.has(sessionId) ? FIRST_ACCOUNT.id : undefined),
    async startInBackground(input, ...rest) {
      const sessions = of(input.account)
      if (!sessions) return missing()
      const started = await sessions.startInBackground(input, ...rest)
      if (started.ok && input.account && sessions !== first) bound.add(started.value.attachId, input.account)
      return started
    },
    resumeInBackground: async (sessionId, ...rest) => {
      const account = bound.of(sessionId)
      const sessions = of(account)
      if (!sessions) return missing()
      const resumed = await sessions.resumeInBackground(sessionId, ...rest)
      if (resumed.ok && account) bound.add(resumed.value.attachId, account)
      return resumed
    },
    attach: (attachId, cwd) => holding(attachId)?.attach(attachId, cwd) ?? missing(),
    async checkStart(path, cwd, sessionId) {
      const sessions = sessionId ? holding(sessionId) : first
      return sessions ? sessions.checkStart?.(path, cwd) : refusalFailure('account-missing')
    },
    stop: async (attachId) => holding(attachId)?.stop(attachId) ?? missing(),
    remove: async (attachId) => holding(attachId)?.remove(attachId) ?? missing(),
    metadata: {
      ...first.metadata,
      startedSessionId: async (attachId, ...rest) => holding(attachId)?.metadata.startedSessionId(attachId, ...rest),
      liveJobAttachId: async (sessionId) => holding(sessionId)?.metadata.liveJobAttachId(sessionId)
    }
  }
}

/** Die Einstellungen von Claude Code für einen Start: aus dem Ordner seines Kontos, ohne Angabe aus dem ersten. */
export function accountPreferences(first: SessionPreferences, agentOf: AgentOf): SessionPreferences {
  const of = (account: string | undefined) =>
    account && isFurtherAccount(account) ? agentOf(account)?.preferences : first
  return {
    settingsVariables: first.settingsVariables,
    bypassDisclaimerAccepted: (account) => of(account)?.bypassDisclaimerAccepted() ?? false,
    claudeDefaults: async (folder, shell, model, account) => of(account)?.claudeDefaults(folder, shell, model) ?? {},
    autoModeHidden: async (folder, shell, account) => of(account)?.autoModeHidden(folder, shell) ?? false
  }
}
