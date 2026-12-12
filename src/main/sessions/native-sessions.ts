import { randomUUID } from 'node:crypto'
import { parse } from 'valibot'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import { applyNativeEvent, type NativeSnapshot } from '../../shared/sessions/native-session'
import { nativeSessionId as sessionId } from '../../shared/sessions/native-values'
import type { ProviderUse } from '../../shared/sessions/provider-policy'
import type { NativeAgentProvider, NativeReply } from '../ports/native-agent-provider'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { NativeFolders } from '../ports/native-folders'
import type { AppData } from '../ports/app-data'
import type { HistoryQuery, HistoryPage } from '../../shared/sessions/provider-history'
import { nativeOverview } from './native-overview'
import { createSessionOwnership } from '../providers'
import { createNativeConversation, type NativeConversation } from './native-conversation'
import { nativeStore, saveNative, type NativeEntry } from './native-store'

type Current = NativeEntry['conversation']
type Registry = Map<SessionId, NativeConversation>

// Ein gespeicherter Lauf beweist nach einem Neustart weder Erfolg noch eine aktuelle Freigabe.
function restored(entry: NativeEntry) {
  const { snapshot } = entry.conversation
  const last = entry.conversation.history.at(-1)
  if (snapshot.phase !== 'active' && last?.events.length !== 0) return entry
  const event = {
    kind: 'connection-lost' as const,
    sessionId: snapshot.sessionId,
    sequence: snapshot.sequence + 1
  }
  const next = applyNativeEvent(snapshot, event)
  if (!('reason' in next)) {
    last?.events.push(event)
    entry.conversation.snapshot = next
  }
  return entry
}

export function createNativeSessions(
  data: Pick<AppData, 'readChecked' | 'update'>,
  provider: NativeAgentProvider,
  folders: NativeFolders,
  files?: Pick<EnvironmentFiles, 'readText'> & Partial<Pick<EnvironmentFiles, 'list'>>,
  allows?: (root: string, use: ProviderUse, cwd?: string) => boolean,
  ownership = createSessionOwnership()
) {
  function allowed(root: string, cwd: string, options?: Pick<ProviderUse, 'profile' | 'model'>) {
    return !allows || allows(root, { instanceId: provider.id, kind: 'native', preview: !options, ...options }, cwd)
  }
  let loaded: NativeReply<Registry> | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let disposed = false

  function save(later = false): NativeReply<true> {
    if (!loaded || 'reason' in loaded || disposed) return { reason: 'storage' }
    if (later) {
      timer ??= setTimeout(() => save(), 250)
      return { value: true }
    }
    clearTimeout(timer)
    timer = undefined
    return saveNative(
      data,
      Array.from(loaded.value.values(), (item) => item.entry)
    )
  }

  // Erst beim ersten nativen Zugriff lesen. Terminal-Listen brauchen weder Datei noch Anbieter.
  function registry(): NativeReply<Registry> {
    if (loaded) return loaded
    const read = nativeStore(data)
    if ('reason' in read) return read
    const value: Registry = new Map()
    for (const entry of read.value)
      value.set(
        entry.conversation.snapshot.sessionId,
        createNativeConversation(restored(entry), provider, save, folders, overview.changed, ownership, files, allowed)
      )
    loaded = { value }
    return loaded
  }

  const overview = nativeOverview(() => {
    const all = registry()
    return 'reason' in all ? undefined : Array.from(all.value.values(), (item) => item.entry)
  }, save)

  function list(root: AbsolutePath): NativeReply<NativeSnapshot[]> {
    const all = registry()
    if ('reason' in all) return all
    const entries = Array.from(all.value.values()).filter((item) => item.entry.environment === root)
    return { value: entries.map((item) => item.snapshot) }
  }

  function find(root: AbsolutePath, id: SessionId): NativeReply<NativeConversation> {
    const all = registry()
    if ('reason' in all) return all
    const found = all.value.get(id)
    return found?.entry.environment === root ? { value: found } : { reason: 'missing' }
  }

  async function discover(root: AbsolutePath, id: SessionId, query: HistoryQuery): Promise<NativeReply<HistoryPage>> {
    const found = find(root, id)
    if ('reason' in found) return found
    const item = found.value
    if (!provider.discover || item.snapshot.providerId !== provider.id) return { reason: 'unsupported' }
    const permitted = () => !disposed && allowed(root, item.entry.cwd)
    if (!permitted()) return { reason: 'permission-required' }
    const all = registry()
    if ('reason' in all) return all
    const known = new Set<string>()
    for (const entry of all.value.values()) {
      const state = entry.snapshot
      if (state.providerId === provider.id && state.accountId === item.snapshot.accountId) known.add(state.threadId)
    }
    const reply = await provider.discover(id, query, known)
    return permitted() ? reply : { reason: 'permission-required' }
  }

  async function open(root: AbsolutePath, key?: string): Promise<NativeReply<Current>> {
    if (!allowed(root, root)) return { reason: 'permission-required' }
    const claim = await folders.claim(root, key, false)
    if ('reason' in claim) return claim
    try {
      return await openBound(root, claim.value.path, claim.value.key)
    } finally {
      claim.value.dispose()
    }
  }

  async function openBound(root: AbsolutePath, cwd: AbsolutePath, folder: string): Promise<NativeReply<Current>> {
    if (!allowed(root, cwd)) return { reason: 'permission-required' }
    const all = registry()
    if ('reason' in all) return all
    const access = await provider.connection()
    if (access.state !== 'ready') return { reason: access.reason }
    if (disposed) return { reason: 'unavailable' }
    if (!allowed(root, cwd)) return { reason: 'permission-required' }
    const id = parse(sessionId, randomUUID())
    const reply = await provider.open({ sessionId: id, accountId: access.accountId, cwd }, (event) =>
      all.value.get(id)?.receive(event)
    )
    if ('reason' in reply) return reply
    const snapshot = reply.value
    const refused = checkBinding(snapshot, id, access.accountId, allowed(root, cwd))
    if (refused) {
      await provider.close(id)
      return { reason: refused }
    }
    return register(all.value, snapshot, root, cwd, folder)
  }

  function checkBinding(
    snapshot: NativeSnapshot,
    id: SessionId,
    account: NativeSnapshot['accountId'],
    permitted: boolean
  ): 'wrong-session' | 'permission-required' | undefined {
    if (!permitted) return 'permission-required'
    if (disposed || snapshot.accountId !== account || snapshot.sessionId !== id || snapshot.providerId !== provider.id)
      return 'wrong-session'
    return undefined
  }

  async function register(
    all: Registry,
    snapshot: NativeSnapshot,
    root: AbsolutePath,
    cwd: AbsolutePath,
    folder: string
  ): Promise<NativeReply<Current>> {
    const id = snapshot.sessionId
    const conversation: Current = { snapshot, history: [] }
    const item = createNativeConversation(
      { kind: 'native', environment: root, cwd, folder, conversation, lastActivity: Date.now() },
      provider,
      save,
      folders,
      overview.changed,
      ownership,
      files,
      allowed
    )
    if (!item.attach(snapshot)) {
      await provider.close(id)
      return { reason: 'busy' }
    }
    all.set(id, item)
    const saved = save()
    if ('reason' in saved) {
      await item.close()
      all.delete(id)
      return saved
    }
    overview.changed(root)
    return { value: conversation }
  }

  function active(root?: AbsolutePath) {
    if (!loaded || 'reason' in loaded) return []
    return [...loaded.value.values()].filter((item) => item.running() && (!root || root === item.entry.environment))
  }
  function runningCount(root?: AbsolutePath) {
    return active(root).length
  }
  async function stop(root?: AbsolutePath) {
    await Promise.allSettled(active(root).map((item) => item.stop()))
  }
  function shutdown() {
    if (runningCount()) return stop()
  }
  function dispose() {
    if (timer) save()
    disposed = true
    if (loaded && 'value' in loaded) for (const item of loaded.value.values()) item.dispose()
  }
  return {
    name: 'native.stop',
    shutdown,
    stop,
    runningCount,
    canProbe: (root: AbsolutePath) => !disposed && allowed(root, root),
    overview,
    provider,
    list,
    discover,
    find,
    open,
    dispose,
    folders: folders.list
  }
}
export type NativeSessions = ReturnType<typeof createNativeSessions>
