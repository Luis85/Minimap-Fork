/** Was über den Listen offen ist, mit dem neuesten Stand seiner Zeile: eine Session, ein Pull Request, ein Formular. */
import { computed, type Ref } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import type { RemotePull } from '../../../../shared/remote/pulls'
import type { Route } from '../route'
import { mainForm } from './use-new-session'

interface Listed {
  route: Readonly<Ref<Route>>
  rows: Readonly<Ref<RemoteRow[] | undefined>>
  pulls: () => RemotePull[] | undefined
  /** Der Hauptchat, den der Reiter „Chat“ zeigt. */
  home: Readonly<Ref<RemoteRow | undefined>>
}

export function useOpened({ route, rows, pulls, home }: Listed) {
  const session = computed(() => {
    const { tab, session: open } = route.value
    if (tab === 'chat' && (!open || open.main !== undefined)) return home.value
    return open && (rows.value?.find((row) => row.id === open.id) ?? open)
  })
  const pull = computed(() => {
    const open = route.value.pull
    return open && (pulls()?.find((row) => row.id === open.id) ?? open)
  })
  /** Was in der Liste markiert ist. */
  const selected = computed(() => (route.value.tab === 'pulls' ? pull.value : session.value)?.id)
  /** Das offene Formular: leer für eine neue Session oder Idee, sonst die Session, die es fortsetzt, oder sein Pull Request. */
  const form = computed(() => {
    const { form: open, from } = route.value
    return open && ((from && session.value?.id) ?? pull.value?.id ?? '')
  })
  /** Ob etwas offen ist; auf dem Handy verdeckt es die Liste. */
  const detail = computed(
    () => route.value.tab === 'chat' || form.value !== undefined || !!(session.value ?? pull.value)
  )
  /** Das Formular, das gerade zu sehen ist: das des Hauptchats, solange er nicht begann, das unter den Sessions und das am Fuß eines Pull Requests. */
  const writing = computed(() => {
    if (form.value !== undefined || session.value) return form.value
    const { tab } = route.value
    return pull.value?.id ?? (tab === 'chat' ? mainForm : tab === 'sessions' ? '' : undefined)
  })
  /** Die Session, die der neue Chat fortsetzt. */
  const source = computed(() => {
    const { from } = route.value
    return from && session.value && { ...session.value, ...from }
  })
  /** Der Pull Request, in dem der neue Chat beginnt. */
  const inPull = computed(() => {
    const { from, form: open } = route.value
    return open && from && pull.value && !session.value ? { ...pull.value, ...from } : undefined
  })
  return { inPull, session, pull, selected, form, detail, writing, source }
}
