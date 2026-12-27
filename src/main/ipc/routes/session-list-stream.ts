/** Übersetzt den Listenstrom für die bestehenden Ereignisse des Fensters. */
import * as v from 'valibot'
import { sessionOverviewList, sessionsWatch } from '../../../shared/agent-api/operations/read-sessions'
import { native } from '../../../shared/contract/native'
import { sessions } from '../../../shared/contract/sessions'
import { publish } from '../../page/publish'
import type { WindowConnection } from '../../ports/connection'
import { windowStream, type AgentOperationParts } from './agent-operations'

export function followSessionList(parts: AgentOperationParts, page: WindowConnection, chat: boolean) {
  const stop = new AbortController()
  const root = parts.registry.environmentOf(page)?.path
  const scope = parts.scopeOf(page)
  async function forward() {
    const stream = await windowStream(parts, page, sessionsWatch.id, { details: true, native: chat }, stop.signal)
    if ('reason' in stream) return
    for await (const entry of stream) {
      if (stop.signal.aborted || !scope.alive || parts.registry.environmentOf(page)?.path !== root) return
      if (!('snapshot' in entry) && !('change' in entry)) return
      const result = v.safeParse(sessionOverviewList, 'snapshot' in entry ? entry.snapshot : entry.change)
      if (!result.success) return
      if (chat) publish(page, native.overviewChanged, result.output)
      else publish(page, sessions.changed, result.output)
    }
  }
  const dispose = () => stop.abort()
  void forward().then(dispose, dispose)
  return { dispose }
}
