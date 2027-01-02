import { computed, ref, shallowRef, watch, type Ref } from 'vue'
import type { RemoteInboxRow } from '../../../../shared/remote/inbox'
import { listInbox } from './use-contact-avatars'
import { useConnection } from './use-connection'

/** Eine Suche holt nur Vorschauen. Eine späte Antwort darf die nächste Suche nicht ersetzen. */
export function useChatSearch(
  project: () => string | undefined,
  query: Ref<string>,
  source: () => RemoteInboxRow[],
  archivedBy: () => string | undefined
) {
  const { send, device, paired } = useConnection()
  const result = shallowRef<RemoteInboxRow[]>()
  const busy = ref(false)
  const failed = ref(false)
  const attempt = ref(0)
  const term = computed(() => query.value.trim())
  watch(
    [project, term, () => device.value.inbox && paired.value, archivedBy, attempt],
    ([id, text, allowed], _, cleanup) => {
      result.value = undefined
      failed.value = false
      busy.value = !!(allowed && text && id)
      if (!allowed || !text || !id) return
      let current = true
      const search = async () => {
        const answer = await listInbox(send, { project: id, term: text })
        if (!current) return
        busy.value = false
        if ('reason' in answer || !answer.projects.some((p) => p.id === id && p.agentChats)) {
          failed.value = true
          return
        }
        result.value = answer.rows.filter((row) => row.projectId === id)
      }
      const timer = setTimeout(() => void search(), 250)
      cleanup(() => {
        current = false
        clearTimeout(timer)
      })
    }
  )
  const matches = computed(() => {
    const address = archivedBy()
    const rows =
      result.value ??
      source().filter((row) =>
        [...row.agents, row.title, row.prompt, row.excerpt].join(' ').toLowerCase().includes(term.value.toLowerCase())
      )
    return rows
      .filter((r) => !address || (r.archived && r.members?.includes(address)))
      .sort((a, b) => a.quietMs - b.quietMs)
  })
  return { matches, busy, failed, retry: () => attempt.value++ }
}
