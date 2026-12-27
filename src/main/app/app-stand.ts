/**
 * Meldet `app.updated` (remote-control/142): Beim Start mit einem anderen Stand als zuletzt, einmal. Aus dem Quelltext
 * gehört der Commit dazu; lässt er sich nicht lesen, bleibt alles, wie es war, und der nächste Start vergleicht wieder.
 */
import * as v from 'valibot'
import { appStand } from '../../shared/contract/events/app'
import type { AppShell } from '../ports/app-shell'
import type { EventSink } from '../ports/event-sink'
import type { GitWorkflow } from '../ports/git'
import type { LastStand } from '../ports/last-stand'

interface StandParts {
  info: Pick<ReturnType<AppShell['info']>, 'version' | 'packaged' | 'appPath'>
  git: Pick<GitWorkflow, 'head'>
  last: LastStand
  events: Pick<EventSink, 'publish'>
}

async function standNow({ info, git }: Pick<StandParts, 'info' | 'git'>) {
  const head = info.packaged ? undefined : await git.head(info.appPath)
  if (head && 'reason' in head) return undefined
  const stand = v.safeParse(appStand, head ? `${info.version}+${head.value.trim()}` : info.version)
  return stand.success ? stand.output : undefined
}

export async function reportUpdate(parts: StandParts): Promise<void> {
  const { last, events } = parts
  const to = await standNow(parts)
  const from = last.read()
  if (!to || from === undefined || from === to) return
  // Erst festhalten, dann melden: Lieber fehlt es nach einem Absturz einmal, als dass es sich wiederholt.
  if (last.save(to) && from) events.publish('app.updated', { from, to })
}
