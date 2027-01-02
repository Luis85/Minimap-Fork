/**
 * Wohin das Eingabefeld außerhalb eines Chats schreibt (remote-control/269): in eine verknüpfte Session oder, ohne sie,
 * wie bisher in einen neuen Chat. Es gibt eine Verknüpfung je Gerät. In einem offenen Chat ruht sie.
 */
import { computed, shallowRef, watch, type Ref } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import type { Route } from '../route'
import { isReadOnly } from '../sessions/session-groups'
import { storedTarget, storeTarget, type StoredTarget } from '../target-store'
import { useConnection } from './use-connection'
import type { useOpened } from './use-opened'

interface Parts {
  agents: Readonly<Ref<boolean>>
  route: Readonly<Ref<Route>>
  opened: Pick<ReturnType<typeof useOpened>, 'session' | 'form'>
  rows: Readonly<Ref<RemoteRow[] | undefined>>
  /** Öffnet einen Chat über dem, was gerade offen ist. */
  openAside: (row: RemoteRow) => void
}

export function useTarget({ route, opened, rows, openAside, agents }: Parts) {
  const { paired } = useConnection()
  const kept = shallowRef<StoredTarget | undefined>(paired.value ? storedTarget() : undefined)
  if (!paired.value) storeTarget(undefined)

  function keep(value: StoredTarget | undefined): void {
    kept.value = value
    storeTarget(value)
  }
  watch(paired, (now) => {
    if (!now) keep(undefined)
  })

  /** Ihre Zeile; fehlt, bis die Liste da ist, und wenn die Session nicht mehr darin steht. */
  const row = computed(() => rows.value?.find(({ id }) => id === kept.value?.id))
  // Der Name gilt auch noch, wenn die Session aus der Liste verschwindet.
  watch(row, (now) => {
    if (now && now.title !== kept.value?.title) link(now)
  })
  /** Ein Chat ist zu sehen oder wird begonnen, nicht nur etwas, das über ihm liegt. */
  const resting = computed(() => {
    // In der Agentenansicht bestimmt der Empfänger das Ziel. Die Verknüpfung bleibt für andere Ansichten erhalten.
    if (route.value.tab === 'chats' && agents.value) return true
    const { page, ticket, link: linked } = route.value
    return !page && !ticket && !linked && (opened.form.value !== undefined || !!opened.session.value)
  })
  /** Eben gewählt: Das Feld nimmt einmal den Fokus. */
  let chosen = false

  function link({ id, title, project, kind }: RemoteRow): void {
    keep({ id, title, project, kind })
  }
  return {
    /** Die verknüpfte Session, wo das Eingabefeld ihr gerade gilt. */
    shown: computed(() => (resting.value ? undefined : kept.value)),
    resting,
    row,
    /** Was sich wählen lässt: jede Session, die läuft und vom Handy Nachrichten annimmt, zuletzt benutzte zuerst. */
    choices: computed(() =>
      (rows.value ?? [])
        .filter((one) => one.status !== 'ended' && !isReadOnly(one))
        .toSorted((a, b) => (a.quietMs ?? 0) - (b.quietMs ?? 0))
    ),
    choose(one: RemoteRow): void {
      chosen = true
      link(one)
    },
    takeFocus(): boolean {
      const now = chosen
      chosen = false
      return now
    },
    release: () => keep(undefined),
    open: () => row.value && openAside(row.value)
  }
}
