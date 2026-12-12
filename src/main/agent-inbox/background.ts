import type { InboxCoordinator } from './coordinator'
import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import type { Disposable } from '../ports/disposable'
import { APP_FILES, type AppData } from '../ports/app-data'
import type { InboxTray } from '../ports/inbox-tray'
import type { InboxDelivery } from './delivery-service'

interface Parts {
  data: AppData
  delivery: Pick<InboxDelivery, 'subscribe' | 'read' | 'emergency' | 'runningCount'>
  tray: InboxTray | undefined
  open(): void
  quit(): void
}
type Retained = { subscription: Disposable; paused: boolean }
type Status = 'on' | 'off' | 'unavailable'

// Kein Start aus einer gespeicherten Pfadliste. Erst die aktuell bestätigte
// Umgebung liefert ihre lokale Inbox-ID, auch bei mehreren Worktree-Fenstern.
export function createInboxBackground({ data, delivery, tray, open, quit }: Parts) {
  const entries = new Map<string, Retained>()
  const blocked = new Set<string>()
  let status: ReturnType<InboxTray>
  let closed = false
  function redraw() {
    if (!entries.size) {
      status?.dispose()
      status = undefined
      return
    }
    const paused = [...entries.values()].filter((entry) => entry.paused).length
    status?.update({ roots: entries.size, running: delivery.runningCount(), paused })
  }
  async function emergency() {
    if (closed) return false
    const result = await delivery.emergency()
    return 'ok' in result && result.ok
  }
  function detach(id: string) {
    const entry = entries.get(id)
    entries.delete(id)
    entry?.subscription.dispose()
    redraw()
  }
  function retain(root: AbsolutePath, id: string) {
    if (entries.has(id)) return
    const subscription = delivery.subscribe(root, (snapshot) => {
      const entry = entries.get(id)
      if (entry?.subscription !== subscription) return
      entry.paused = snapshot.settings.paused
      redraw()
    })
    const entry = { subscription, paused: false }
    entries.set(id, entry)
    redraw()
    void delivery.read(root).then((snapshot) => {
      if (entries.get(id) !== entry) return
      entry.paused = snapshot.settings.paused
      redraw()
    })
  }
  function saved(id: string) {
    const record = data.inspect(APP_FILES.inboxBackground)
    if (record.kind === 'missing') return false
    if (record.kind !== 'read') return undefined
    return v.is(v.literal(true), record.value[id])
  }
  function apply(root: AbsolutePath, id: string, enabled?: boolean): Status {
    if (closed || !tray) return 'unavailable'
    if (enabled === false) {
      blocked.add(id)
      detach(id)
    }
    try {
      const previous = saved(id)
      if (previous === undefined) return 'unavailable'
      const requested = enabled ?? (previous && !blocked.has(id))
      if (requested) {
        status ??= tray({ open, emergency, quit })
        if (!status) return 'unavailable'
      }
      if (requested !== previous && enabled !== undefined) {
        data.setKey(APP_FILES.inboxBackground, id, requested)
        if (saved(id) !== requested) {
          detach(id)
          return 'unavailable'
        }
      }
      if (!requested) return 'off'
      blocked.delete(id)
      retain(root, id)
      return 'on'
    } catch {
      detach(id)
      return 'unavailable'
    }
  }
  async function change(
    coordinator: InboxCoordinator,
    context: AbsolutePath,
    live: () => boolean,
    enabled?: boolean
  ): Promise<Status> {
    if (closed || !tray) return 'unavailable'
    const result = await coordinator.run(context, async ({ root, id }) =>
      live() ? apply(root, id, enabled) : ('unavailable' as const)
    )
    return typeof result === 'string' ? result : 'unavailable'
  }
  function dispose() {
    closed = true
    for (const entry of entries.values()) entry.subscription.dispose()
    entries.clear()
    redraw()
  }
  return { apply, change, active: () => entries.size > 0, dispose }
}

export type InboxBackground = ReturnType<typeof createInboxBackground>
