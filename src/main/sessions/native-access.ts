/**
 * Was die Regeln einem Gespräch erlauben und warum nicht: Rechte der Umgebung und Kontoauswahl des Projekts
 * (mehrere-konten/19, D20). Dazu der Klick des Nutzers nach einer geänderten Anmeldung (mehrere-konten/20, D22).
 */
import type { AbsolutePath } from '../../shared/brands'
import type { NativeCapabilities } from '../../shared/sessions/native-provider'
import type { NativeSnapshot } from '../../shared/sessions/native-session'
import type { ProviderUse } from '../../shared/sessions/provider-policy'
import type { NativeAgentProvider, NativeReply } from '../ports/native-agent-provider'
import type { NativeEntry } from './native-store'

type Id = NativeSnapshot['providerId']
type Options = Pick<ProviderUse, 'profile' | 'model' | 'existing'>

/** Die Regeln eines Anbieters oder Kontos. */
export interface NativeAccess {
  allows: (root: string, cwd: string, options?: Options) => boolean
  /** Der Grund, wenn `allows` ablehnt: Das Konto ist im Projekt aus, sonst das Recht. */
  refusal: (root: string, cwd: string) => { reason: 'account-off' | 'permission-required' }
}

/** Die Regeln aller Chats, je Anbieter oder Konto. */
export function nativeAccess(
  allows: ((root: string, use: ProviderUse, cwd?: string) => boolean) | undefined,
  accountOn: ((root: string, instanceId: string, cwd?: string) => boolean) | undefined,
  disposed: () => boolean
) {
  function accessFor(instanceId: Id): NativeAccess['allows'] {
    return (root, cwd, options) =>
      !disposed() &&
      (!allows || allows(root, { instanceId, kind: 'native', preview: !options?.model, ...options }, cwd))
  }
  const refusalFor =
    (instanceId: Id): NativeAccess['refusal'] =>
    (root, cwd) => ({ reason: accountOn?.(root, instanceId, cwd) === false ? 'account-off' : 'permission-required' })
  function permittedOptions(root: AbsolutePath, id: Id, data: NativeCapabilities) {
    const permitted = accessFor(id)
    const models = data.models.filter(({ id: model }) => permitted(root, root, { model, profile: 'read-only' }))
    const profiles = data.profiles.filter((profile) =>
      models.some(({ id: model }) => permitted(root, root, { model, profile }))
    )
    return { ...data, models, profiles }
  }
  return {
    accessFor,
    refusalFor,
    accessOf: (id: Id): NativeAccess => ({ allows: accessFor(id), refusal: refusalFor(id) }),
    permittedOptions
  }
}

/** Dieselben Regeln, gebunden an ein Gespräch und seinen Ordner. */
export function conversationAccess({ environment, cwd }: NativeEntry, access: NativeAccess | undefined) {
  return {
    allowed: (options?: Options) => !access || access.allows(environment, cwd, options),
    denied: () => access?.refusal(environment, cwd) ?? ({ reason: 'permission-required' } as const)
  }
}

interface LoginChange<T> extends ReturnType<typeof conversationAccess> {
  provider: Pick<NativeAgentProvider, 'connection'>
  current: () => NativeSnapshot
  attached: () => boolean
  /** Kein Lauf, kein Binden, kein Schließen und keine Dateiänderung im Gang. */
  idling: () => boolean
  close: () => Promise<NativeReply<true>>
  resume: () => Promise<NativeReply<T>>
  refresh: (snapshot: NativeSnapshot) => void
}

/**
 * Der Nutzer setzt mit der Anmeldung fort, die das Konto jetzt hat. Die neue Kennung gilt erst, wenn der Anbieter den
 * Thread mit ihr fortsetzt; sonst fragt der Chat wieder. Sendet nichts.
 */
export async function acceptChangedLogin<T>(parts: LoginChange<T>): Promise<NativeReply<T>> {
  const { provider, current, refresh, resume } = parts
  if (!parts.allowed()) return parts.denied()
  const access = await provider.connection()
  if (access.state !== 'ready') return { reason: access.reason }
  if (!parts.idling()) return { reason: 'busy' }
  // Der Prozess der alten Anmeldung endet zuerst; seine Belegung gilt der alten Kennung.
  if (parts.attached()) {
    const closed = await parts.close()
    if ('reason' in closed) return closed
  }
  const { accountId } = current()
  refresh({ ...current(), accountId: access.accountId })
  const resumed = await resume()
  if ('reason' in resumed) refresh({ ...current(), accountId })
  return resumed
}
