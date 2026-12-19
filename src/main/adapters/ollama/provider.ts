/**
 * Anbieter „Ollama“ (ADR 0029): nur nativer Chat (G1), festes Konto „local“ (G11). Dieses Modul liefert Verbindung,
 * Verfügbarkeit, Modelle und Fähigkeiten. Öffnen, Start, Resume und Antworten folgen mit ollama-integration/06; bis
 * dahin lehnen sie mit `unsupported` ab und `capabilities` bestätigt keinen Weg, also bietet das Register keinen
 * Start an.
 */
import * as v from 'valibot'
import { targets } from '../../../shared/provider-settings'
import type { NativeCapabilities, NativeConnection } from '../../../shared/sessions/native-provider'
import { accountId, providerId, type NativeReason } from '../../../shared/sessions/native-values'
import type { OllamaAvailability } from '../../../shared/sessions/ollama'
import type { NativeAgentProvider, NativeReply } from '../../ports/native-agent-provider'
import type { OllamaApi, OllamaReason } from '../../ports/ollama-api'
import type { ProviderInstance } from '../../ports/provider-instance'
import { readModels } from './models'

const id = v.parse(providerId, targets.ollama.instanceId)
const local = v.parse(accountId, 'local')

const reasons: Record<OllamaReason, NativeReason> = {
  'server-unreachable': 'offline',
  'server-gone': 'connection-lost',
  timeout: 'timeout',
  canceled: 'canceled',
  'model-missing': 'missing',
  'model-without-tools': 'unsupported',
  'model-without-thinking': 'unsupported',
  rejected: 'failed',
  'invalid-reply': 'invalid-result'
}

/** Der Grund der Ollama-API als Grund einer nativen Session. */
export function nativeReasonOf(reason: OllamaReason): NativeReason {
  return reasons[reason]
}

/** Erst HTTP, dann die Installation (Befund §6). Antwortet ein fremder Dienst, gilt Ollama als nicht bereit. */
export async function ollamaAvailability(
  api: Pick<OllamaApi, 'version'>,
  installed: () => Promise<boolean>,
  signal?: AbortSignal
): Promise<OllamaAvailability> {
  const version = await api.version(signal)
  if ('value' in version) return { state: 'ready', version: version.value }
  return (await installed()) ? { state: 'not-running' } : { state: 'not-installed' }
}

export function connectionOf(availability: OllamaAvailability): NativeConnection {
  if (availability.state === 'ready') return { state: 'ready', subscription: true, accountId: local }
  if (availability.state === 'not-installed') return { state: 'missing', subscription: false, reason: 'not-installed' }
  return { state: 'unavailable', subscription: false, reason: 'offline' }
}

interface OllamaDeps {
  api: OllamaApi
  /** Ob Ollama an einem bekannten Ort liegt; nur gefragt, wenn der Server nicht antwortet. */
  installed: () => Promise<boolean>
}

export function ollamaProvider({ api, installed }: OllamaDeps) {
  const availability = (signal?: AbortSignal) => ollamaAvailability(api, installed, signal)
  const models = (signal?: AbortSignal) => readModels(api, signal)
  // Anmelden und Abmelden tun nichts und liefern nur den Zustand (G11).
  const connection = async () => connectionOf(await availability())
  const unsupported = async () => ({ reason: 'unsupported' }) as const
  async function capabilities(): Promise<NativeReply<NativeCapabilities>> {
    const state = await availability()
    if (state.state !== 'ready') return { reason: state.state === 'not-installed' ? 'not-installed' : 'offline' }
    const found = await models()
    if ('reason' in found) return { reason: nativeReasonOf(found.reason) }
    // Aufwand, Profile und Funktionen bestätigt erst die Schleife aus ollama-integration/06.
    const listed = found.value.map((model) => ({ id: model.name, efforts: [], defaultEffort: null }))
    return { value: { version: state.version, models: listed, profiles: [], features: {} } }
  }
  const native: NativeAgentProvider = {
    id,
    connection,
    signIn: connection,
    cancelSignIn: connection,
    signOut: connection,
    capabilities,
    open: unsupported,
    resume: unsupported,
    start: unsupported,
    interrupt: unsupported,
    answer: unsupported,
    close: unsupported
  }
  const instance: ProviderInstance = { instanceId: id, native }
  return { instance, availability, models }
}
