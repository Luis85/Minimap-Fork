/** Die Berichte der offenen Projekte, ein geöffneter und seine Tickets (remote-control/143). Alles lebt so lange wie seine Ansicht. */
import { inject, onScopeDispose, provide, ref, shallowRef, type InjectionKey, type Ref } from 'vue'
import type { RemoteLinked } from '../../../../shared/remote/about'
import type { RemotePage, RemotePageList, RemotePageTicket } from '../../../../shared/remote/pages'
import { allowPages, listPages, readPage, readPageTicket, type PageProblem } from '../api/pages'
import type { LinkRef } from '../../../../shared/sessions/chat-links'
import { readLinked } from '../api/about'
import type { Send, Unread } from '../api/sessions'
import { useConnection } from './use-connection'
import { useRepeat } from './use-repeat'
import { useSureGone } from './use-sure-gone'

const EVERY_MS = 10_000

/** Liest immer wieder, bis die Ansicht geht; `gone`: Das gibt es nicht mehr. */
function useReading<T extends object>(
  ask: (send: Send, left: AbortSignal) => Promise<T | Unread | { reason: 'unavailable' }>,
  gone?: () => void
) {
  const { send, paired } = useConnection()
  const value = shallowRef<T>()
  /** Der letzte Versuch brachte nichts; Gelesenes bleibt stehen. */
  const failed = ref(false)
  const left = new AbortController()
  const refresh = useRepeat(
    () => paired.value && !left.signal.aborted,
    () => EVERY_MS,
    async () => {
      const read = await ask(send, left.signal)
      if (left.signal.aborted) return
      const lost = !!gone && 'reason' in read && read.reason === 'gone'
      failed.value = 'reason' in read && !lost
      if (lost) return missing()
      if ('reason' in read) return
      found()
      value.value = read as T
    }
  )
  const { missing, found } = useSureGone(() => gone?.(), refresh)
  onScopeDispose(() => left.abort())
  return { value, failed, refresh }
}

export function usePageList() {
  const { send } = useConnection()
  const { value: list, failed, refresh } = useReading<RemotePageList>(listPages)
  const saving = ref(false)
  /** Woran das Erlauben oder Zurücknehmen zuletzt scheiterte. */
  const problem = ref<{ project: string; reason: PageProblem }>()
  async function allow(project: string, on: boolean): Promise<void> {
    saving.value = true
    problem.value = undefined
    const reason = await allowPages(send, { project, on })
    if (reason) problem.value = { project, reason }
    await refresh()
    saving.value = false
  }
  return { list, failed, refresh, saving, problem, allow }
}

export const usePage = (id: string, gone: () => void) =>
  useReading<RemotePage>((send, left) => readPage(send, id, left), gone)
export const usePageTicket = (page: string, ticket: string, gone: () => void) =>
  useReading<RemotePageTicket>((send, left) => readPageTicket(send, page, ticket, left), gone)
export const useLinked = (session: string, link: LinkRef, gone: () => void) =>
  useReading<RemoteLinked>((send, left) => readLinked(send, session, link, left), gone)

type Links = RemotePage['links']
/** Wohin die Verweise des offenen Berichts führen, für jeden Text darin. */
const linksKey: InjectionKey<Readonly<Ref<Links>>> = Symbol('pageLinks')
export const providePageLinks = (links: Readonly<Ref<Links>>): void => provide(linksKey, links)
export const usePageLinks = (): Readonly<Ref<Links>> => inject(linksKey, ref({}))
