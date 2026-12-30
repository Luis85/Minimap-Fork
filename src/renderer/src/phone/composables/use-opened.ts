/** Was über den Listen offen ist, mit dem neuesten Stand seiner Zeile: eine Session, ein Pull Request, eine Unterhaltung, ein Formular. */
import { computed, type Ref } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import type { RemoteInboxRow } from '../../../../shared/remote/inbox'
import type { RemoteFeature, RemotePull } from '../../../../shared/remote/pulls'
import type { Route } from '../route'
import { featureRow } from '../pulls/feature-tree'
import { treeForm } from '../composer/composer-places'

interface Listed {
  route: Readonly<Ref<Route>>
  rows: Readonly<Ref<RemoteRow[] | undefined>>
  pulls: () => RemotePull[] | undefined
  /** Die Features, die das Backlog kennt. */
  features: () => readonly RemoteFeature[] | undefined
  letters: Readonly<Ref<readonly RemoteInboxRow[] | undefined>>
}

export function useOpened({ route, rows, pulls, features, letters }: Listed) {
  const session = computed(() => {
    const open = route.value.session
    return open && (rows.value?.find((row) => row.id === open.id) ?? open)
  })
  const pull = computed(() => {
    const open = route.value.pull
    return open && (pulls()?.find((row) => row.id === open.id) ?? open)
  })
  /** `undefined` auch, wenn die Liste es nicht oder nicht mehr nennt. */
  const feature = computed(() => {
    const open = route.value.feature
    return open && features()?.find(({ id, project }) => id === open.id && project === open.project)
  })
  const inbox = computed(() => {
    const open = route.value.inbox
    return open && (letters.value?.find((row) => row.id === open.id) ?? open)
  })
  /** Was in der Liste markiert ist. */
  const selected = computed(() => {
    const { tab, grant } = route.value
    if (grant) return grant.request.id
    if (tab === 'inbox') return inbox.value?.id
    if (tab !== 'pulls') return session.value?.id
    const { feature: open } = route.value
    return pull.value?.id ?? (open && featureRow(open))
  })
  /** Das offene Formular: leer für eine neue Session oder Idee, sonst die Session, die es fortsetzt. */
  const form = computed(() => {
    const { form: open, from } = route.value
    return open && ((from && session.value?.id) ?? '')
  })
  /** Ob etwas offen ist; auf dem Handy verdeckt es die Liste. */
  const detail = computed(
    () =>
      form.value !== undefined ||
      !!(
        route.value.grant ??
        session.value ??
        pull.value ??
        route.value.feature ??
        inbox.value ??
        route.value.agents ??
        route.value.checks ??
        route.value.pages ??
        route.value.page
      )
  )
  /** Das Formular, das gerade zu sehen ist: eines für sich, das am Fuß eines Chats oder Pull Requests, sonst das unter der Liste. */
  const writing = computed(() => {
    if (form.value !== undefined) return form.value
    return session.value ? treeForm(session.value.id) : (pull.value?.id ?? '')
  })
  /** Die Session, die der neue Chat fortsetzt. */
  const source = computed(() => {
    const { from } = route.value
    return from && session.value && { ...session.value, ...from }
  })
  return { session, pull, feature, inbox, selected, form, detail, writing, source }
}
