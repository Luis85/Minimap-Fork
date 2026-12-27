/** „PR erstellen“ in einem Chat (remote-control/212): was hineinkäme und wohin, die Bestätigung, und warum es nicht geht. */
import { computed, reactive, ref, shallowRef, watch } from 'vue'
import type { RemoteRow, RemoteView } from '../../../../shared/remote'
import type { IdeaPlace } from '../../../../shared/remote/publish'
import type { RemotePull } from '../../../../shared/remote/pulls'
import type { RemoteWork, RemoteWorkShown } from '../../../../shared/remote/work'
import { publishWork, readPlace, readWork, type WorkProblem } from '../api/ideas'
import type { Unread } from '../api/sessions'
import { useConnection } from './use-connection'

/** Der offene Pull Request, zu dem ein Chat schon gehört. */
export interface LinkedPull {
  /** Fehlt, solange ihn nur Git kennt. */
  number: number | undefined
  known: RemotePull | undefined
}
interface WorkChat {
  session: RemoteRow
  view: RemoteView | undefined
  status: RemoteRow['status']
  linked: LinkedPull | undefined
}

/** Was die Ansicht eines Chats davon zeigt. */
export type ChatWork = ReturnType<typeof useWork>

/** Der Rechner war nicht zu erreichen; sonst ist es seine Antwort. */
const isUnread = <T extends object>(read: T | Unread): read is Unread =>
  'reason' in read && (read.reason === 'offline' || read.reason === 'failed')

/** `lead` führt zum Pull Request. */
export function useWork(
  chat: Readonly<WorkChat>,
  lead: (number: number | undefined, known: RemotePull | undefined) => void
) {
  const { send, device, online } = useConnection()
  const { id } = chat.session
  const work = shallowRef<RemoteWork>()
  const place = shallowRef<IdeaPlace>()
  /** Der Rechner war nicht zu erreichen, oder der Auftrag scheiterte. */
  const failed = ref<WorkProblem>()
  const open = ref(false)
  const sending = ref(false)
  /** Bleibt, bis die Antwort feststeht: Derselbe Aufruf legt nicht zweimal an. */
  let request = crypto.randomUUID()

  /** Eine Idee hat ihren eigenen Weg (`use-idea-draft.ts`). */
  const offered = computed(() => {
    const { kind, idea, closed } = chat.session
    return device.value.start && kind === 'native' && !idea && !closed && !!chat.view?.history?.entries.length
  })
  const working = computed(() => chat.status === 'running' || chat.status === 'needs-you')
  const number = computed(
    () => chat.linked?.number ?? (work.value && 'number' in work.value ? work.value.number : undefined)
  )
  const shown = computed<RemoteWorkShown | undefined>(() =>
    work.value && 'files' in work.value ? work.value : undefined
  )
  /** Es gibt ihn schon, mit oder ohne Nummer. */
  const exists = computed(() => !!chat.linked || number.value !== undefined)
  /** Warum hier gerade keiner entstehen kann; dann ist der Knopf gesperrt. */
  const refusal = computed<WorkProblem | undefined>(() => {
    if (working.value) return 'busy'
    return work.value && 'reason' in work.value ? work.value.reason : undefined
  })

  /** Aus den Änderungen dieses Chats kann jetzt einer entstehen. */
  const creatable = computed(() => offered.value && !exists.value && !refusal.value)

  async function look(): Promise<void> {
    const read = await readWork(send, id)
    work.value = isUnread(read) ? undefined : read
    if (!work.value) failed.value ??= 'unconfirmed'
  }
  async function load(): Promise<void> {
    failed.value = undefined
    place.value = undefined
    const [target] = await Promise.all([readPlace(send, id), look()])
    if (isUnread(target)) failed.value = 'unconfirmed'
    else if ('reason' in target) failed.value = target.reason
    else place.value = target
  }
  // Nach jedem Lauf kann es andere Änderungen geben; was dasteht, stimmt der Nutzer erst danach zu.
  watch(
    () => offered.value && online.value && !working.value && !chat.linked,
    (wanted) => {
      if (wanted) void (open.value ? load() : look())
    },
    { immediate: true }
  )

  function toggle(on: boolean): void {
    open.value = on
    if (on && !working.value) void load()
  }
  /** Führt zum Pull Request des Chats oder zeigt, was in einen neuen käme. */
  function tap(): void {
    if (exists.value) lead(number.value, chat.linked?.known)
    else toggle(!open.value)
  }
  async function create(): Promise<void> {
    if (sending.value || !place.value || !shown.value || refusal.value) return
    sending.value = true
    failed.value = undefined
    const { repository, isPublic } = place.value
    const { title, version } = shown.value
    const done = await publishWork(send, { request, id, repository, isPublic, title, version })
    if ('number' in done) {
      work.value = done
      open.value = false
    } else {
      if (done.reason !== 'unconfirmed') {
        request = crypto.randomUUID()
        // Ein Commit kann schon entstanden sein, oder das Ziel ist ein anderes: Der nächste Versuch gilt dem neuen Stand.
        await load()
      }
      failed.value = done.reason
    }
    sending.value = false
  }
  return reactive({
    offered,
    creatable,
    exists,
    number,
    refusal,
    shown,
    place,
    failed,
    open,
    sending,
    tap,
    toggle,
    load,
    create
  })
}
