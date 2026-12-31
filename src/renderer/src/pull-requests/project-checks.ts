/** Die Checks des Projekts in Worten, für den Rechner und das Handy (checks/06). */
import type { pullRequestMessages } from '../../../shared/i18n/pull-requests'
import type { ProjectCheck } from '../../../shared/pr-checks'
import { durationWord } from '../costs/format'

type Words = (typeof pullRequestMessages)['de']['prChecks']['local']

type Judged = Pick<ProjectCheck, 'state' | 'manual' | 'does'>
const isDocument = ({ does }: Judged) => does?.kind === 'document'
export function checkWord(check: Judged, words: Words): string {
  const { state, manual } = check
  // Ein Dokument nimmt man an oder nicht; durchfallen kann es nicht (checks/24).
  if (isDocument(check) && (state === 'passed' || state === 'failed' || state === 'held')) return words.document[state]
  return manual && state === 'held' ? words.yourTurn : words.states[state]
}

/** Bei einer Sichtprüfung mit Ergebnis steht, dass es ein Mensch gab, statt einer Dauer. */
export const judgedBy = (check: Judged, words: Words): string | undefined =>
  check.manual && !isDocument(check) && (check.state === 'passed' || check.state === 'failed')
    ? words.byHuman
    : undefined

/** Geprüfter Commit und Dauer; solange er läuft, steht die Dauer noch nicht fest. */
export function checkFacts(check: ProjectCheck, head: string, words: Words): string {
  const { commit, durationMs, state, manual, remote } = check
  const short = commit?.slice(0, 7)
  return [
    remote !== undefined && words.elsewhere,
    short && (commit === head ? words.commit(short) : words.older(short)),
    judgedBy(check, words),
    !manual && durationMs !== undefined && state !== 'running' && durationWord(durationMs)
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Warum er noch nicht zählt. */
export function checkDetail(
  { state, because, remote }: Pick<ProjectCheck, 'state' | 'because' | 'remote'>,
  words: Words
) {
  if (remote !== undefined)
    return [words.remoteName(remote), state === 'absent' && words.notThere].filter(Boolean).join(' ')
  if (state === 'approval') return words.approval
  if (state === 'missing') return words.absent
  return because && words.because[because]
}
