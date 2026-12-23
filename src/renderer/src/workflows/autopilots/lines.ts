/** Was eine Zeile und der Dialog der Autopiloten in Worten sagen (workflows/76). */
import type { PrWatchState } from '../../../../shared/pull-request-watch'
import type { Messages } from '../../../../shared/i18n'
import type { Trigger } from '../../../../shared/workflows/triggers'
import { formatWhen } from '../../util/format'
import { describeEvent, type ProjectChoices } from '../event-names'
import { libraryError } from '../library'
import type { Autopilot, AutopilotRun } from '../../../../shared/workflows/autopilots/list'
import type { SetupProblem } from './setup'
import { texts } from './texts'

type Workflows = Messages['workflows']

/** Der Auslöser in einer Zeile: ein Ereignis mit seinem Filter, sonst die Art mit ihrem Ziel. */
export function triggerLine(trigger: Trigger, project: ProjectChoices, labels: Workflows['monitor']['triggers']) {
  if (trigger.kind === 'event') return describeEvent(trigger.event, trigger.where ?? {}, project)
  const kind = labels[trigger.kind]
  if (trigger.kind === 'schedule') return `${kind} · ${trigger.minutes} ${labels.minutes}`
  return 'path' in trigger ? `${kind} · ${trigger.path}` : kind
}

export function stateLine({ state, reason }: Pick<Autopilot, 'state' | 'reason'>): string {
  const t = texts()
  return reason ? `${t.states[state]} · ${t.paused[reason]}` : t.states[state]
}

/** „PR 341 · Suche nach Dateinamen · gestartet vor 24 Min.“; den Titel nur, wenn die App ihn schon kennt. */
export function runLine({ phase, pull, at }: AutopilotRun, title: string | undefined, now: number): string {
  const t = texts()
  const when = formatWhen(at, now)
  const words = { running: t.started, 'needs-you': t.started, finished: t.finished, stopped: t.stopped }
  return [pull && `PR ${pull}`, title, words[phase](when)].filter(Boolean).join(' · ')
}

/** „GitHub · nicht angemeldet · gelesen vor 5 Min.“ */
export function githubLine({ at, reason }: PrWatchState, now: number): string {
  const t = texts().github
  const read = at !== null && (now - at < 60_000 ? t.now : t.at(formatWhen(at, now)))
  return ['GitHub', reason && t.reasons[reason], read].filter(Boolean).join(' · ')
}

export function problemText(problem: SetupProblem, t: Workflows): string {
  const own = texts()
  switch (problem.kind) {
    case 'name':
      return own.nameInvalid
    case 'draft':
      return own.draftChanged
    case 'loop':
      return own.loop
    case 'rights':
      return own.rightsChanged
    case 'library':
      return problem.problem.reason === 'exists' ? own.nameTaken : libraryError(problem.problem, t.library)
    case 'run':
      return t.monitor.errors[problem.reason]
  }
}
