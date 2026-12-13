import type { DraftWrite } from '../../shared/sessions/native-draft'
import { randomUUID } from 'node:crypto'
import { parse } from 'valibot'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import { applyNativeEvent, type NativeSnapshot } from '../../shared/sessions/native-session'
import { nativeSessionId as sessionId } from '../../shared/sessions/native-values'
import type { NativeAgentProvider, NativeReply } from '../ports/native-agent-provider'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { NativeFolders } from '../ports/native-folders'
import type { NativeIndex } from '../ports/native-index'
import type { AppData } from '../ports/app-data'
import { nativeOverview } from './native-overview'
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
  primary: NativeAgentProvider,
  folders: NativeFolders,
  files?: Pick<EnvironmentFiles, 'readText'> & Partial<Pick<EnvironmentFiles, 'list'>>,
  others: NativeAgentProvider[] = [],
  index?: NativeIndex
) {
  const providers = new Map([primary, ...others].map((item) => [item.id, item]))
  const providerFor = (id: NativeSnapshot['providerId']) => providers.get(id)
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

  // Ein gespeicherter Thread bleibt an seinen Anbieter gebunden. Ohne Adapter
  // bleibt er lesbar, reconnectThread verweigert eine abweichende Anbieter-ID.
  function registry(): NativeReply<Registry> {
    if (loaded) return loaded
    const read = nativeStore(data)
    if ('reason' in read) return read
    const value: Registry = new Map()
    for (const entry of read.value)
      value.set(
        entry.conversation.snapshot.sessionId,
        createNativeConversation(
          restored(entry),
          providerFor(entry.conversation.snapshot.providerId) ?? primary,
          save,
          folders,
          overview.changed,
          files,
          index
        )
      )
    loaded = { value }
    return loaded
  }

  const overview = nativeOverview(() => {
    const all = registry()
    return 'reason' in all ? all : { value: Array.from(all.value.values(), (item) => item.entry) }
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

  function saveDraft(root: AbsolutePath, input: DraftWrite): NativeReply<true> {
    const found = find(root, input.sessionId)
    if ('reason' in found) return found
    const { entry } = found.value
    if ((entry.draft?.revision ?? null) !== input.previous) return { reason: 'busy' }
    const previous = entry.draft
    entry.draft = input.draft
    const result = save()
    if ('reason' in result) entry.draft = previous
    return result
  }

  function deleteHistory(root: AbsolutePath, id: SessionId): NativeReply<true> {
    const all = registry()
    if ('reason' in all) return all
    const item = all.value.get(id)
    if (!item || item.entry.environment !== root) return { reason: 'missing' }
    if (!item.canDelete()) return { reason: 'busy' }
    all.value.delete(id)
    const saved = save()
    if ('reason' in saved) {
      all.value.set(id, item)
      return saved
    }
    item.dispose()
    overview.changed(root)
    return saved
  }

  function claudeIds(): SessionId[] {
    const all = registry()
    if ('reason' in all) return []
    return Array.from(all.value.values())
      .filter((item) => item.snapshot.providerId === 'claude')
      .map((item) => item.snapshot.sessionId)
  }
  async function open(root: AbsolutePath, key?: string, providerId = primary.id): Promise<NativeReply<Current>> {
    const provider = providerFor(providerId)
    if (!provider) return { reason: 'unsupported' }
    const claim = await folders.claim(root, key, false)
    if ('reason' in claim) return claim
    try {
      return await openBound(root, claim.value.path, claim.value.key, provider)
    } finally {
      claim.value.dispose()
    }
  }

  async function openBound(
    root: AbsolutePath,
    cwd: AbsolutePath,
    folder: string,
    provider: NativeAgentProvider,
    seed?: { accountId: NativeSnapshot['accountId']; text: string; name: string }
  ): Promise<NativeReply<Current>> {
    const all = registry()
    if ('reason' in all) return all
    const access = await provider.connection()
    if (access.state !== 'ready') return { reason: access.reason }
    if (seed && seed.accountId !== access.accountId) return { reason: 'wrong-account' }
    if (disposed) return { reason: 'unavailable' }
    const id = parse(sessionId, randomUUID())
    const reply = await provider.open({ sessionId: id, accountId: access.accountId, cwd }, (event) =>
      all.value.get(id)?.receive(event)
    )
    if ('reason' in reply) return reply
    const snapshot = reply.value
    if (
      snapshot.accountId !== access.accountId ||
      snapshot.sessionId !== id ||
      snapshot.providerId !== provider.id ||
      disposed
    ) {
      await provider.close(id)
      return { reason: 'wrong-session' }
    }
    const conversation: Current = { snapshot, history: [] }
    const item = createNativeConversation(
      {
        kind: 'native',
        environment: root,
        cwd,
        folder,
        conversation,
        lastActivity: Date.now(),
        ...(seed
          ? {
              title: seed.name,
              draft: { revision: randomUUID(), text: seed.text, quote: '', items: [], references: [] }
            }
          : {})
      },
      provider,
      save,
      folders,
      overview.changed,
      files,
      index
    )
    item.attach(snapshot)
    all.value.set(id, item)
    const saved = save()
    if ('reason' in saved) {
      all.value.delete(id)
      await provider.close(id)
      return saved
    }
    overview.changed(root)
    return { value: conversation }
  }

  async function fork(
    root: AbsolutePath,
    input: { sessionId: SessionId; commandId: string; sequence: number; text: string; name: string }
  ): Promise<NativeReply<Current>> {
    const source = find(root, input.sessionId)
    if ('reason' in source) return source
    const { snapshot, entry } = source.value
    if (source.value.running() || snapshot.sequence !== input.sequence) return { reason: 'busy' }
    if (!entry.conversation.history.some((turn) => turn.commandId === input.commandId))
      return { reason: 'invalid-input' }
    const provider = providerFor(snapshot.providerId)
    if (!provider) return { reason: 'unsupported' }
    const lease = await folders.claim(root, entry.folder, false)
    if ('reason' in lease) return lease
    try {
      if (lease.value.path !== entry.cwd) return { reason: 'missing-folder' }
      return await openBound(root, entry.cwd, lease.value.key, provider, {
        accountId: snapshot.accountId,
        text: input.text,
        name: input.name
      })
    } finally {
      lease.value.dispose()
    }
  }
  function active(root?: AbsolutePath) {
    if (!loaded || 'reason' in loaded) return []
    return [...loaded.value.values()].filter((item) => item.running() && (!root || root === item.entry.environment))
  }
  function runningCount(root?: AbsolutePath, providerId?: NativeSnapshot['providerId']) {
    return active(root).filter((item) => !providerId || item.snapshot.providerId === providerId).length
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
    overview,
    providerFor,
    claudeIds,
    list,
    find,
    deleteHistory,
    fork,
    saveDraft,
    open,
    dispose,
    folders: folders.list
  }
}
export type NativeSessions = ReturnType<typeof createNativeSessions>
