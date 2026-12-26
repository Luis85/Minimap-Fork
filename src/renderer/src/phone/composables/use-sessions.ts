/** Die Liste der Sessions, auch über einer geöffneten: für die Ansicht, die Zahl am Reiter und die nächste, die wartet. */
import { computed, ref, shallowRef } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import type { RemoteGroup } from '../../../../shared/remote/groups'
import { listGroups } from '../api/groups'
import { listSessions, sendAction } from '../api/sessions'
import { movedBeside, type Beside } from '../sessions/reorder'
import { isReadOnly } from '../sessions/session-groups'
import { treesOf, withBranches, type ChatTree } from '../sessions/tree'
import { useConnection } from './use-connection'
import { useLive } from './use-live'
import { useNotifications } from './use-notifications'

export function useSessions() {
  const { send } = useConnection()
  const { report } = useNotifications()
  /** `undefined`, bis die erste Liste da ist. */
  const rows = shallowRef<RemoteRow[]>()
  /** Die eigenen Gruppen, nach Namen geordnet. */
  const groups = shallowRef<RemoteGroup[]>([])
  /** Der Rechner antwortete, aber nicht mit einer Liste. */
  const failed = ref(false)
  const waiting = computed(() => rows.value?.filter((row) => row.status === 'needs-you') ?? [])
  /** In so vielen Gesprächen braucht dich etwas. */
  const count = computed(() => treesOf(rows.value ?? []).filter(({ front }) => front.status === 'needs-you').length)

  async function load(): Promise<void> {
    const before = rows.value ?? []
    const [read, own] = await Promise.all([listSessions(send), listGroups(send)])
    if (!('reason' in own)) groups.value = own
    failed.value = 'reason' in read && read.reason === 'failed'
    if ('reason' in read) return
    rows.value = read
    report(
      [...before, ...read].map((row) => row.id),
      waiting.value.map((row) => row.id)
    )
  }
  const { refresh } = useLive('', load)
  /** Liest sie neu; `true`, sobald die neue Liste da ist, `false`, wenn weiter die alte gilt. */
  async function renew(): Promise<boolean> {
    const before = rows.value
    await refresh()
    return rows.value !== before
  }
  /** Die nächste, der du hier antworten kannst, außer `id`. */
  const nextAfter = (id: string | undefined): RemoteRow | undefined =>
    waiting.value.find((row) => row.id !== id && !isReadOnly(row))
  /** Der Chat liegt mit seinen Zweigen im Archiv, bevor die nächste Liste es sagt. */
  function archived(id: string): void {
    const gone = withBranches(rows.value ?? [], id)
    rows.value = rows.value?.filter((row) => !gone.includes(row.id))
  }
  /** Macht ein Gespräch zum Favoriten oder nimmt es ihm; `false`: Der Rechner nahm es nicht an. */
  async function favor({ root, members }: ChatTree): Promise<boolean> {
    const marked = members.filter(({ favorite }) => favorite)
    const on = !marked.length
    const ids = (on ? [root] : marked).map(({ id }) => id)
    rows.value = rows.value?.map((row) => {
      if (!ids.includes(row.id)) return row
      const { favorite: _before, ...rest } = row
      return on ? { ...rest, favorite: true as const } : rest
    })
    const sent = await Promise.all(ids.map((id) => sendAction(send, { id, decision: 'favorite', on })))
    await refresh()
    return sent.every((result) => result === 'done')
  }
  /** Stellt ein Gespräch neben ein anderes; `false`: Der Rechner nahm es nicht an. */
  async function move(id: string, place: Beside): Promise<boolean> {
    rows.value = rows.value && movedBeside(rows.value, id, place)
    const sent = await sendAction(send, { id, decision: 'move', ...place })
    await refresh()
    return sent === 'done'
  }
  return { rows, groups, failed, refresh, renew, count, nextAfter, archived, favor, move }
}
