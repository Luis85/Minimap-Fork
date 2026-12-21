import type { AutopilotView, AutopilotRunView, RunOutcome } from '../../shared/autopilot/runs'
import { messages } from '../../shared/i18n/current'

type EventName =
  | 'git'
  | 'claude'
  | 'auth'
  | 'trust'
  | 'ready'
  | 'picked'
  | 'started'
  | 'result'
  | 'fetched'
  | 'advanced'
  | 'offline'
  | 'cleaned'
  | 'locked'
  | 'unavailable'
  | 'invalid'
  | 'stopped'
export interface CommandEvent {
  event: EventName
  ticket?: string
  result?: RunOutcome
}
export function eventLine(value: CommandEvent, json: boolean) {
  if (json) return JSON.stringify({ version: 1, ...value })
  const words = messages().status
  return [
    words.autopilotCli[value.event],
    value.ticket?.replace(/[\r\n]/g, ' '),
    value.result && words.autopilotRun[value.result]
  ]
    .filter(Boolean)
    .join(' · ')
}

const key = (run: AutopilotRunView) => JSON.stringify([run.ticket, run.start])
/** Vorhandene Läufe beim Start nicht erneut melden. */
export function reportRuns(initial: readonly AutopilotRunView[], emit: (event: CommandEvent) => void) {
  let previous = new Map(initial.map((run) => [key(run), run]))
  let picking = new Set<string>()
  return ({ starting, runs }: Pick<AutopilotView, 'starting' | 'runs'>) => {
    for (const ticket of starting) if (!picking.has(ticket)) emit({ event: 'picked', ticket })
    for (const run of runs) {
      const old = previous.get(key(run))
      const { ticket, result } = run
      if (!old) {
        if (!picking.has(ticket) && !starting.includes(ticket)) emit({ event: 'picked', ticket })
        if (run.sessionId) emit({ event: 'started', ticket })
      }
      if (old?.result !== result && result !== 'running') emit({ event: 'result', ticket, result })
      if (run.cleanedAt && !old?.cleanedAt) emit({ event: 'cleaned', ticket })
    }
    previous = new Map(runs.map((run) => [key(run), run]))
    picking = new Set(starting)
  }
}
