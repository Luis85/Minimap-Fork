/** Die Checks des Projekts in Worten, für den Rechner und das Handy (checks/06). */
import type { pullRequestMessages } from '../../../shared/i18n/pull-requests'
import type { ProjectCheck } from '../../../shared/pr-checks'
import { durationWord } from '../costs/format'

type Words = (typeof pullRequestMessages)['de']['prChecks']['local']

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
