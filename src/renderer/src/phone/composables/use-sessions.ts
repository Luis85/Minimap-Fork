/** Die Liste der Sessions, auch über einer geöffneten: für die Ansicht, die Zahl am Reiter und die nächste, die wartet. */
import { computed, ref, shallowRef } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import { listSessions } from '../api/sessions'
import { isReadOnly } from '../session-groups'
import { useConnection } from './use-connection'
import { useLive } from './use-live'
import { useNotifications } from './use-notifications'

const isMain = ({ main }: RemoteRow): boolean => main !== undefined

export function useSessions() {
  const { send } = useConnection()
  const { report } = useNotifications()
  /** `undefined`, bis die erste Liste da ist. */
  const rows = shallowRef<RemoteRow[]>()
  /** Der Rechner antwortete, aber nicht mit einer Liste. */
  const failed = ref(false)
  const waiting = computed(() => rows.value?.filter((row) => row.status === 'needs-you') ?? [])
  /** Hauptchats stehen im eigenen Reiter. */
  const others = computed(() => rows.value?.filter((row) => !isMain(row)))
  /** Wie viele dich brauchen, je Reiter. */
  const counts = computed(() => {
    const chat = waiting.value.filter(isMain).length
    return { chat, sessions: waiting.value.length - chat }
  })

  async function load(): Promise<void> {
    const before = rows.value ?? []
    const read = await listSessions(send)
    failed.value = 'reason' in read && read.reason === 'failed'
    if ('reason' in read) return
    rows.value = read
    report(
      [...before, ...read].map((row) => row.id),
      waiting.value.map((row) => row.id)
    )
  }
  const { refresh } = useLive('', load)
  /** Die nächste, der du hier antworten kannst, außer `id`. */
  const nextAfter = (id: string | undefined): RemoteRow | undefined =>
    waiting.value.find((row) => row.id !== id && !isReadOnly(row))
  /** Der Hauptchat ist geleert: Die nächste Liste kennt ihn nicht mehr als solchen. */
  const cleared = (id: string): void => void (rows.value = rows.value?.filter((row) => row.id !== id))
  return { rows, failed, refresh, others, counts, nextAfter, cleared }
}
