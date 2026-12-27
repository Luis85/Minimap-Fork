import * as v from 'valibot'
import { sessionsTimeline } from '../../../shared/agent-api/operations/native-turns'
import { windowStream, type AgentOperationParts } from './agent-operations'
import type { AbsolutePath, SessionId } from '../../../shared/brands'
import { native } from '../../../shared/contract/native'
import type { NativeSessions } from '../../sessions'
import type { Connection, WindowConnection } from '../../ports/connection'
import type { Disposable } from '../../ports/disposable'
import { WindowPart, type ScopeOf } from '../../page/connection-scope'
import { publish } from '../../page/publish'

type Item = Extract<ReturnType<NativeSessions['find']>, { value: unknown }>['value']

function subscriptions(page: WindowConnection) {
  const listeners = new Map<SessionId, Disposable>()
  function remove(id: SessionId) {
    listeners.get(id)?.dispose()
    listeners.delete(id)
  }
  return {
    page,
    listeners,
    remove,
    dispose: () => {
      for (const id of listeners.keys()) remove(id)
    }
  }
}

export function nativeFollows(
  scopeOf: ScopeOf,
  rootOf: (page: Connection) => AbsolutePath | undefined,
  controls: Map<SessionId, Connection>,
  operations?: AgentOperationParts
) {
  const follows = new WindowPart<ReturnType<typeof subscriptions>>()
  async function watch(page: WindowConnection, item: Item, after?: number) {
    const scope = scopeOf(page)
    const { listeners } = follows.of(scope, () => subscriptions(page))
    const { sessionId } = item.snapshot
    const alive = () => scope.alive && rootOf(page) === item.entry.environment
    const release = () => {
      if (controls.get(sessionId) === page) controls.delete(sessionId)
    }
    if (!operations) {
      if (!listeners.has(sessionId)) {
        const subscription = item.subscribe(
          (event) => {
            if (alive()) publish(page, native.updated, event)
          },
          (state) => {
            if (alive()) publish(page, native.resynced, state)
          }
        )
        listeners.set(sessionId, {
          dispose() {
            subscription.dispose()
            release()
          }
        })
      }
      return { value: item.replay(after ?? item.snapshot.sequence) }
    }
    const previous = listeners.get(sessionId)
    if (previous && after === undefined) return { value: { events: [] } }
    const stop = new AbortController()
    const subscription = {
      dispose() {
        stop.abort()
        if (listeners.get(sessionId) === subscription) release()
      }
    }
    listeners.set(sessionId, subscription)
    previous?.dispose()
    const close = () => {
      if (listeners.get(sessionId) === subscription) {
        subscription.dispose()
        listeners.delete(sessionId)
      }
    }
    const unavailable = { reason: 'unavailable' } as const
    try {
      const input = { session: sessionId, after: after ?? item.snapshot.sequence, details: true }
      const stream = await windowStream(operations, page, sessionsTimeline.id, input, stop.signal)
      if ('reason' in stream) {
        close()
        return unavailable
      }
      const reader = stream[Symbol.asyncIterator]()
      const first = await reader.next()
      if (first.done || !('snapshot' in first.value) || !alive() || stop.signal.aborted) {
        close()
        return unavailable
      }
      const snapshot = v.safeParse(sessionsTimeline.snapshot, first.value.snapshot)
      if (!snapshot.success || !snapshot.output.replay) {
        close()
        return unavailable
      }
      async function forward() {
        while (alive() && !stop.signal.aborted) {
          const next = await reader.next()
          if (next.done || !alive() || stop.signal.aborted) return
          if ('snapshot' in next.value) {
            publish(page, native.resynced, { sessionId, reload: true })
            continue
          }
          if (!('change' in next.value)) return
          const changed = v.safeParse(sessionsTimeline.change, next.value.change)
          if (!changed.success) return
          if (changed.output.native) publish(page, native.updated, changed.output.native)
          if (changed.output.reset) publish(page, native.resynced, changed.output.reset)
        }
      }
      function ended() {
        const unexpected = !stop.signal.aborted && alive() && listeners.get(sessionId) === subscription
        close()
        if (unexpected) publish(page, native.resynced, { sessionId, disconnected: true })
      }
      void forward().then(ended, ended)
      return { value: snapshot.output.replay }
    } catch {
      close()
      return unavailable
    }
  }
  return { watch, follows }
}
