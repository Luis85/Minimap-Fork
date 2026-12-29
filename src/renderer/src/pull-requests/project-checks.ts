/** Die Checks des Projekts in Worten, für den Rechner und das Handy (checks/06). */
import type { pullRequestMessages } from '../../../shared/i18n/pull-requests'
import type { ProjectCheck } from '../../../shared/pr-checks'
import { m } from '../composables/use-i18n'

type Words = (typeof pullRequestMessages)['de']['prChecks']['local']

/** `45 s`, `2 min 30 s`, `1 h 4 min`: genauer als `formatDuration` der Kosten, das ab einer Minute die Sekunden weglässt. */
export function durationWord(ms: number): string {
  const units = m().costs.duration
  const seconds = Math.round(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  if (minutes >= 60) return units.hours(Math.floor(minutes / 60), minutes % 60)
  if (!minutes) return units.seconds(seconds)
  return seconds % 60 ? `${units.minutes(minutes)} ${units.seconds(seconds % 60)}` : units.minutes(minutes)
}

/** Geprüfter Commit und Dauer; solange er läuft, steht die Dauer noch nicht fest. */
export function checkFacts({ commit, durationMs, state }: ProjectCheck, head: string, words: Words): string {
  const short = commit?.slice(0, 7)
  return [
    short && (commit === head ? words.commit(short) : words.older(short)),
    durationMs !== undefined && state !== 'running' && durationWord(durationMs)
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Warum er noch nicht zählt. */
export function checkDetail({ state, because }: Pick<ProjectCheck, 'state' | 'because'>, words: Words) {
  if (state === 'approval') return words.approval
  if (state === 'missing') return words.absent
  return because && words.because[because]
}
