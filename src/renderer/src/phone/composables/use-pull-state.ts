/**
 * Was an einem geöffneten Pull Request gerade gilt: seine Zeile, der jüngste Stand der Prüfungen und worauf er wartet,
 * aus der Zeile der Liste und den Einzelheiten.
 */
import { computed, watch } from 'vue'
import { pullWaits, type RemotePull, type RemotePullView } from '../../../../shared/remote/pulls'
import { askedQuestion } from '../pulls/asked-question'
import { ciOf, failedNames } from '../pulls/pull-words'

interface PullStateParts {
  answer: () => RemotePullView | undefined
  /** Die Zeile der Liste. */
  listed: () => RemotePull
  /** Hier arbeitet jemand am Pull Request. */
  working: () => boolean
  /** Eben gelesene Prüfungen, für die Liste. */
  ci: (ci: NonNullable<RemotePull['ci']>) => void
}

export function usePullState({ answer, listed, working, ci }: PullStateParts) {
  const shown = computed(answer)
  // Bis zum vollen Stand gilt die Zeile der Liste: Sie kann jünger sein als der gemerkte.
  const row = computed(() => (shown.value && !shown.value.pending ? shown.value.row : listed()))
  const view = computed(() => shown.value?.view)
  /** Der Stand aus eben gelesenen Prüfungen; gemerkte gehen der Liste nicht vor. */
  const checked = computed(() => (shown.value?.agoMs === undefined ? ciOf(view.value?.checks) : undefined))
  /** Die Zeile mit dem jüngsten Stand der Prüfungen. */
  const now = computed((): RemotePull => ({ ...row.value, ...(checked.value && { ci: checked.value }) }))
  // Die Liste zeigt danach dasselbe Wort.
  watch(shown, () => {
    if (checked.value) ci(checked.value)
  })
  /** An einem erledigten gibt es nichts mehr zu tun; er steht nur zum Lesen da. */
  const done = computed(() => !!row.value.done)
  const failedChecks = computed(() => (done.value ? [] : failedNames(view.value?.checks)))
  /** Rot ist die CI schon nach der Liste: Ihr Platz steht dann fest, bevor die Namen da sind und auch, wenn sie ausbleiben. */
  const failing = computed(() => {
    if (failedChecks.value.length) return failedChecks.value
    return row.value.ci === 'failed' && !checked.value && !done.value ? [] : undefined
  })
  const waits = computed(() => {
    const reason = pullWaits(now.value)
    // Rote Prüfungen und die Frage des Autopiloten haben ihre eigene Zeile.
    return reason === 'ci' || (reason === 'answer' && now.value.handover) ? undefined : reason
  })
  /** Arbeitet hier schon eine Session daran, steht die Frage nur noch zum Lesen da. */
  const question = computed(() => {
    if (!row.value.question) return undefined
    const asked = askedQuestion(row.value.question)
    return working() ? { ...asked, choices: [] } : asked
  })
  return { row, view, now, done, failedChecks, failing, waits, question }
}
