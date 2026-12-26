import type { AbsolutePath, SessionId } from '../../../shared/brands'
import { native } from '../../../shared/contract/native'
import type { NativeSessions } from '../../sessions'
import type { Connection } from '../../ports/connection'
import type { Disposable } from '../../ports/disposable'
import { WindowPart, type ScopeOf } from '../../page/connection-scope'
import { publish } from '../../page/publish'

type Item = Extract<ReturnType<NativeSessions['find']>, { value: unknown }>['value']

function subscriptions() {
  const listeners = new Map<SessionId, Disposable>()
  function remove(id: SessionId) {
    listeners.get(id)?.dispose()
    listeners.delete(id)
  }
  return {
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
  controls: Map<SessionId, Connection>
) {
  const follows = new WindowPart<ReturnType<typeof subscriptions>>()
  function watch(page: Connection, item: Item) {
    const scope = scopeOf(page)
    const { listeners } = follows.of(scope, subscriptions)
    const { sessionId } = item.snapshot
    if (!controls.has(sessionId)) controls.set(sessionId, page)
    if (!listeners.has(sessionId)) {
      const subscription = item.subscribe(
        (event) => {
          if (scope.alive && rootOf(page) === item.entry.environment) publish(page, native.updated, event)
        },
        (state) => {
          if (scope.alive && rootOf(page) === item.entry.environment) publish(page, native.resynced, state)
        }
      )
      listeners.set(sessionId, {
        dispose() {
          subscription.dispose()
          if (controls.get(sessionId) === page) controls.delete(sessionId)
        }
      })
    }
  }

  return { watch, follows }
}
