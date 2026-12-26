/**
 * Ein Stand, dem jemand folgt (workflow-board/71): erst der ganze Stand, danach jede Änderung mit steigender
 * Folgenummer, in der Form, aus der das Tor einen Strom der Agenten-API macht (`StreamSource`). Gelesen wird nur, solange
 * jemand zuhört, gesammelt mit `follow`; ein gleicher Stand bleibt still. Jeder Zuhörer bekommt seinen eigenen, darum
 * hält auch nur er den Stand, so wie sein Aufrufer ihn sieht.
 */
import { Failed } from '../../shared/failure'
import { follow } from '../../shared/util/follow'
import type { Disposable } from '../ports/disposable'
import type { Feed } from '../ports/feed'

/** Was sich getan hat: lesen nach der Sammelzeit, gleich lesen, oder der alte Stand gilt nicht mehr. */
export interface FeedTouch {
  touch(): void
  refresh(): void
  forget(): void
}

interface FeedOptions<Value, Change> {
  read(): Promise<Value>
  same(previous: Value, next: Value): boolean
  change(previous: Value, next: Value): Change
  /** Meldet sich an, sobald jemand zuhört; das Ergebnis meldet ab. */
  watch(on: FeedTouch): Disposable
  /** Erfährt jeden neuen Stand, auch den ersten. */
  seen?(value: Value): void
  collectMs: number
  holdMs?: number
  failed(error: unknown): void
}

/** Ein Feed, den sein Dienst beenden kann: Der Zuhörer erfährt es, und es wird nichts mehr gelesen. */
export interface OwnedFeed<Value, Change> extends Feed<Value, Change> {
  end(): void
}

export function createFeed<Value, Change>(options: FeedOptions<Value, Change>): OwnedFeed<Value, Change> {
  const { read, same, change, watch, seen, collectMs, holdMs = 0, failed } = options
  let listener: ((change: { seq: number; value: Change }) => void) | undefined
  let ending: (() => void) | undefined
  let watching: Disposable | undefined
  let closed = false
  let last: { seq: number; value: Value } | undefined
  /** Wer auf den ersten Stand wartet; mit `false` kommt keiner. */
  let waiting: ((arrived: boolean) => void)[] = []
  const settle = (arrived: boolean): void => {
    for (const one of waiting.splice(0)) one(arrived)
  }
  const follower = follow<Value>({
    read,
    same,
    publish(value, seq) {
      const previous = last
      last = { seq, value }
      settle(true)
      if (previous) listener?.({ seq, value: change(previous.value, value) })
      seen?.(value)
    },
    collectMs,
    holdMs,
    failed(error) {
      failed(error)
      settle(false)
    }
  })
  function close(): void {
    if (closed) return
    closed = true
    listener = undefined
    follower.close()
    watching?.dispose()
    settle(false)
    waiting = []
  }
  return {
    subscribe(next) {
      listener = next
      if (!closed) watching ??= watch({ ...follower, refresh: () => void follower.refresh() })
      return { dispose: close }
    },
    async snapshot() {
      if (!last && !closed) {
        const first = new Promise<boolean>((resolve) => waiting.push(resolve))
        void follower.refresh()
        await first
      }
      if (!last) throw new Failed('unexpected')
      return last
    },
    onEnd(next) {
      if (closed) next()
      else ending = next
      return { dispose: () => void (ending = undefined) }
    },
    end() {
      const tell = closed ? undefined : ending
      close()
      tell?.()
    }
  }
}

/** Die offenen Feeds eines Dienstes: Endet er, enden sie alle, und ein später geöffneter beginnt gar nicht erst. */
export function createFeedSet(): {
  own<Value, Change>(feed: OwnedFeed<Value, Change>): Feed<Value, Change>
} & Disposable {
  const open = new Set<{ end(): void }>()
  let ended = false
  return {
    own(feed) {
      if (ended) feed.end()
      else open.add(feed)
      return {
        ...feed,
        subscribe(listener) {
          const listening = feed.subscribe(listener)
          return {
            dispose() {
              open.delete(feed)
              listening.dispose()
            }
          }
        }
      }
    },
    dispose() {
      ended = true
      for (const feed of [...open]) feed.end()
      open.clear()
    }
  }
}
