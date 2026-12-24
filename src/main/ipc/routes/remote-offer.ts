/**
 * Was der Rechner für eine Session vom Handy anbietet (remote-control/10): Anbieter mit Modellen, Aufwand und den zwei
 * Berechtigungen, die es vom Handy gibt. Derselbe Blick prüft vor dem Start die Wahl des Handys noch einmal.
 */
import { safeParse } from 'valibot'
import { isClaudeInstance } from '../../../shared/accounts/instance'
import type { AbsolutePath } from '../../../shared/brands'
import { remoteProfiles, type RemoteProvider } from '../../../shared/remote'
import { permittedNativeProfiles } from '../../../shared/sessions/native-provider'
import type { NativeSnapshot } from '../../../shared/sessions/native-session'
import { providerId } from '../../../shared/sessions/native-values'
import type { NativeSessions } from '../../sessions'

/** Was ein Start wählt; geprüft gegen das Angebot. */
export interface RemoteChoice {
  model: string
  effort: string | null
  profile: RemoteProvider['profiles'][number]
}

type ProviderId = NativeSnapshot['providerId']

export function remoteProviders(
  sessions: NativeSessions,
  /** Das Standardkonto des Ordners für Claude; ohne lesbares keines. */
  account: (root: AbsolutePath) => string | undefined
) {
  /** Die Anbieter, die in diesem Projekt freigegeben sind; bei Claude genau das Standardkonto des Ordners. */
  function allowed(root: AbsolutePath) {
    const others = sessions.mailProviders.map(({ id }) => id).filter((id) => !isClaudeInstance(id))
    const claude = safeParse(providerId, account(root))
    return [...(claude.success ? [claude.output] : []), ...others].filter((id) => sessions.canProbe(root, id))
  }
  async function offered(root: AbsolutePath, id: ProviderId): Promise<RemoteProvider> {
    const none = (state: 'signed-out' | 'unavailable'): RemoteProvider => ({ id, state, models: [], profiles: [] })
    const provider = sessions.providerFor(id)
    if (!provider) return none('unavailable')
    const access = await provider.connection()
    if (access.state === 'sign-in-required' || access.state === 'signing-in') return none('signed-out')
    if (access.state !== 'ready') return none('unavailable')
    const reply = await provider.capabilities()
    if ('reason' in reply || !sessions.canProbe(root, id)) return none('unavailable')
    const permitted = sessions.permittedOptions(root, id, reply.value)
    const possible = permittedNativeProfiles(permitted)
    const profiles = remoteProfiles.filter((profile) => possible.includes(profile))
    if (!profiles.length || !permitted.models.length) return none('unavailable')
    const models = permitted.models.map(({ id: model, efforts, defaultEffort }) => ({
      id: model,
      efforts: [...efforts],
      defaultEffort
    }))
    return { id, state: 'ready', models, profiles }
  }
  return {
    list: (root: AbsolutePath) =>
      Promise.all(
        allowed(root).map((id) =>
          offered(root, id).catch((): RemoteProvider => ({ id, state: 'unavailable', models: [], profiles: [] }))
        )
      ),
    /** Der eine Anbieter, wie er jetzt ist; nichts, wenn er im Projekt nicht (mehr) zur Wahl steht. */
    async find(root: AbsolutePath, id: string): Promise<(RemoteProvider & { instance: ProviderId }) | undefined> {
      const instance = allowed(root).find((item) => item === id)
      return instance && { ...(await offered(root, instance)), instance }
    }
  }
}

/** Ob die Wahl im Angebot steht. Ohne Aufwand gilt der des Anbieters. */
export function offers({ models, profiles }: RemoteProvider, { model, effort, profile }: RemoteChoice): boolean {
  const chosen = models.find(({ id }) => id === model)
  return !!chosen && profiles.includes(profile) && (effort === null || chosen.efforts.includes(effort))
}
