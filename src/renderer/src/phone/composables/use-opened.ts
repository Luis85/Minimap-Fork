/** Was über den Listen offen ist, mit dem neuesten Stand seiner Zeile: eine Session, ein Pull Request, ein Formular. */
import { computed, type Ref } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import type { RemotePull } from '../../../../shared/remote/pulls'
import type { Route } from '../route'
import { ideaForm } from './use-new-session'

interface Listed {
  route: Readonly<Ref<Route>>
  rows: Readonly<Ref<RemoteRow[] | undefined>>
  pulls: () => RemotePull[] | undefined
}

export function useOpened({ route, rows, pulls }: Listed) {
  const session = computed(() => {
    const open = route.value.session
    return open && (rows.value?.find((row) => row.id === open.id) ?? open)
  })
  const pull = computed(() => {
    const open = route.value.pull
    return open && (pulls()?.find((row) => row.id === open.id) ?? open)
  })
  /** Was in der Liste markiert ist. */
  const selected = computed(() => (route.value.tab === 'pulls' ? pull.value : session.value)?.id)
  /** Das offene Formular: leer für „Neue Session“, sonst die Session, die es fortsetzt, oder der Pull Request. */
  const form = computed(() => {
    const { form: open, from, into } = route.value
    return open && ((from && session.value?.id) ?? (into && pull.value?.id) ?? '')
  })
  /** Ob etwas offen ist; auf dem Handy verdeckt es die Liste. */
  const detail = computed(() => form.value !== undefined || !!(session.value ?? pull.value))
  /** Das Formular, das gerade zu sehen ist; das für Ideen steht da, solange keine offen ist. */
  const writing = computed(() => form.value ?? (route.value.tab === 'idea' && !detail.value ? ideaForm : undefined))
  /** Die Session, die der neue Chat fortsetzt. */
  const source = computed(() => {
    const { from } = route.value
    return from && session.value && { ...session.value, ...from }
  })
  /** Der Pull Request, in dessen Worktree der neue Chat beginnt. */
  const target = computed(() => {
    const { into } = route.value
    return into && pull.value ? { ...pull.value, projectId: into } : undefined
  })
  return { session, pull, selected, form, detail, writing, source, target }
}
