/** Tickets mit einem Pull Request verknüpfen und lösen (remote-control/530): ein Auftrag je Tipp, und warum einer nicht ging. */
import { ref, shallowReactive } from 'vue'
import { linkPullTickets, type NotLinked } from '../api/pulls'
import { useConnection } from './use-connection'

/** `linked`: was der Pull Request gerade nennt. `changed`: liest ihn neu. */
export function usePullTickets(pull: () => string, linked: () => readonly string[], changed: () => void) {
  const { send } = useConnection()
  let busy = false
  const problem = ref<NotLinked>()
  /** Was hier gelang, bis der Pull Request es selbst nennt. */
  const done = shallowReactive(new Map<string, boolean>())
  const isLinked = (path: string): boolean => done.get(path) ?? linked().includes(path)

  /** Hier verknüpft oder gelöst, seit das Blatt offen ist. */
  const isFresh = (path: string): boolean => done.has(path)

  async function toggle(path: string): Promise<void> {
    if (busy) return
    busy = true
    problem.value = undefined
    const link = !isLinked(path)
    const change = { link: link ? [path] : [], unlink: link ? [] : [path] }
    const answer = await linkPullTickets(send, { pull: pull(), ...change })
    busy = false
    if ('reason' in answer) problem.value = answer.reason
    else done.set(path, link)
    changed()
  }
  return { problem, isLinked, isFresh, toggle }
}
