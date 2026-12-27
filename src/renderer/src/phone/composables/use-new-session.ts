/**
 * Der Start einer Session. Er lebt so lange wie die Seite, nicht wie das Formular: Wer es verlässt, während der Rechner
 * noch einen Worktree einrichtet, erfährt das Ergebnis trotzdem.
 */
import { reactive, ref, shallowRef } from 'vue'
import type { RemoteRow, RemoteStart } from '../../../../shared/remote'
import type { RemoteMentionRef } from '../../../../shared/remote/mentions'
import { firstSteps, type StartProgress } from '../../../../shared/remote/start-steps'
import { startSession, type StartProblem } from '../api/starts'
import { useConnection } from './use-connection'
import { startPlace } from './use-images'

type Order = Omit<RemoteStart, 'request'>
/** `order` darf den Rechner erst nach seinem Angebot fragen. */
type Asked = Order | (() => Promise<Order | StartProblem>)

/** Das Eingabefeld, das aus einem Gespräch einen neuen Chat beginnt; `session`: der Chat, bei dem es steht. */
export const treeForm = (session: string): string => `tree ${session}`
/** Wo die Anhänge eines Formulars hängen können: am Formular selbst oder am Chat, bei dem es steht. */
const placesOf = (form: string): string[] => [startPlace(form), ...(form.startsWith('tree ') ? [form.slice(5)] : [])]

/** Zu welchem Formular ein Start gehört: der fortgesetzten Session, dem Pull Request oder, leer, „Neue Session“. */
const formOf = ({ source, folder }: Order): string => source?.session ?? (typeof folder === 'object' ? folder.pull : '')

/**
 * `sentFrom`: Eingabefelder, deren Anhänge mitgingen. `linked`: ob die Session mit ihrem Pull Request verknüpft ist; ohne Pull Request immer. `lost`: Diese Einträge aus Minimap,
 * die an einem dieser Eingabefelder hängen, gibt es nicht mehr.
 */
export function useNewSession(
  done: (row: RemoteRow, linked: boolean, sentFrom: string[]) => void,
  kept: [string, string][] = [],
  lost: (places: string[], missing: readonly RemoteMentionRef[]) => void = () => {}
) {
  const { send } = useConnection()
  /** Die nicht abgeschickten Aufträge je Formular, anfangs die von vor dem Neuladen. */
  const drafts = reactive(new Map<string, string>(kept))
  /** Das Formular des letzten Starts. */
  const form = ref('')
  const starting = ref(false)
  const problem = shallowRef<StartProblem>()
  /** Die Schritte des letzten Starts; `since`: seit wann der laufende dauert, nach `performance.now()`. */
  const progress = shallowRef<StartProgress & { since: number }>()
  /** Das Formular eines zweiten Starts, der auf den ersten warten muss. */
  const refused = ref<string>()
  /** Der letzte Start, für „Erneut versuchen“. */
  let last: { order: Asked; of: string | undefined } | undefined
  /** Ein Aufruf mit offenem Ausgang: Dieselbe Eingabe fragt mit derselben Kennung nach, statt neu zu beginnen. */
  let open: { order: string; request: string } | undefined
  let run = 0

  function show(next: StartProgress): void {
    const same = progress.value?.running === next.running
    progress.value = { ...next, since: (same && progress.value?.since) || performance.now() }
  }
  /** Was schon vor der ersten Antwort des Rechners feststeht. */
  const begins = (order?: Order): void =>
    show({ steps: firstSteps(order?.folder === 'worktree' || order?.folder === 'idea'), running: 'checking' })
  function finish(): void {
    starting.value = false
    refused.value = undefined
  }

  /** `true`: Der Chat hat begonnen. `of`: das Formular, wenn der Auftrag es nicht nennt. */
  async function start(order: Asked, of?: string): Promise<boolean> {
    const at = of ?? (typeof order === 'function' ? '' : formOf(order))
    if (starting.value) {
      refused.value = at
      return false
    }
    const own = ++run
    last = { order, of }
    starting.value = true
    problem.value = undefined
    progress.value = undefined
    form.value = at
    begins(typeof order === 'function' ? undefined : order)
    const wanted = typeof order === 'function' ? await order() : order
    if (own !== run) return false
    if ('reason' in wanted) {
      finish()
      problem.value = wanted
      return false
    }
    begins(wanted)
    const key = JSON.stringify(wanted)
    if (open?.order !== key) open = { order: key, request: crypto.randomUUID() }
    const result = await startSession(send, { ...wanted, request: open.request }, (next) => {
      if (own === run) show(next)
    })
    if (own !== run) return false
    finish()
    if ('row' in result) {
      open = undefined
      // Chat und Mindmap teilen sich ein Formular: Ein Text, der nicht mitging, bleibt stehen.
      if (of === undefined || drafts.get(of)?.trim() === wanted.prompt) drafts.delete(form.value)
      const carried = [wanted.images, wanted.files, wanted.mentions].some((list) => list?.length)
      done(result.row, !result.unlinked, carried ? placesOf(form.value) : [])
      return true
    }
    if (result.reason !== 'unconfirmed') open = undefined
    problem.value = result
    if (result.missing) lost(placesOf(form.value), result.missing)
    return false
  }

  /** Vergisst alles, etwa wenn das Gerät nicht mehr gekoppelt ist. */
  function reset(): void {
    run++
    open = undefined
    last = undefined
    finish()
    progress.value = undefined
    problem.value = undefined
    drafts.clear()
  }
  const again = async (): Promise<boolean> => !!last && start(last.order, last.of)
  return { drafts, form, starting, progress, problem, refused, start, again, reset }
}
