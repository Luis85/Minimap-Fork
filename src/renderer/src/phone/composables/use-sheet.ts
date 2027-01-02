/** Welches Eingabefeld für eine neue Session gerade dasteht und was von einem Start dort zu sehen ist. */
import { computed, type Ref } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import type { StartProblem } from '../api/starts'
import type { useNewSession } from './use-new-session'
import type { useOpened } from './use-opened'

interface Sheet {
  opened: Pick<ReturnType<typeof useOpened>, 'writing' | 'detail'>
  rows: Readonly<Ref<RemoteRow[] | undefined>>
  /** Das gewählte Projekt; leer, solange noch keines gewählt ist. */
  project: Readonly<Ref<string>>
  start: Pick<ReturnType<typeof useNewSession>, 'form' | 'starting' | 'problem' | 'refused' | 'drafts' | 'unattached'>
}

export function useSheet({ rows, opened, project, start }: Sheet) {
  /** Womit ein neuer Chat beginnt: nur mit dem gewählten Projekt, nie mit einem geratenen (remote-control/284). */
  const named = computed(() => project.value || undefined)
  const own = computed(() => opened.writing.value === start.form.value)
  /** Der Grund steht im Formular, zu dem er gehört, sonst über der Liste. */
  const problemHere = computed((): StartProblem | undefined => {
    const refused = start.refused.value
    if (refused !== undefined && refused === opened.writing.value) return { reason: 'occupied' }
    return own.value ? start.problem.value : undefined
  })
  /** Seine Anhänge überstanden das Neuladen nicht. */
  const unattachedHere = computed(
    () => start.unattached.value !== undefined && start.unattached.value === opened.writing.value
  )
  const startingHere = computed(() => own.value && start.starting.value)
  /** Wer weggeht oder die App neu öffnet, findet ihn in der Liste wieder. */
  const startingElsewhere = computed(() =>
    start.starting.value && !own.value ? (start.drafts.get(start.form.value) ?? '').trim() : undefined
  )
  /** Der nicht abgeschickte Auftrag eines Formulars. */
  const written = (id: string): string => start.drafts.get(id) ?? ''
  /** Das Eingabefeld unter jeder Liste; mit der der Sessions steht auch das Projekt fest, mit dem es beginnt. */
  const composing = computed(() => !!rows.value && !opened.detail.value)
  return { composing, named, problemHere, startingHere, startingElsewhere, unattachedHere, written }
}
