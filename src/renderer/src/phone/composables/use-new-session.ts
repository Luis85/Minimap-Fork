/**
 * Der Start einer Session. Er lebt so lange wie die Seite, nicht wie das Formular: Wer es verlässt, während der Rechner
 * noch einen Worktree einrichtet, erfährt das Ergebnis trotzdem.
 */
import { reactive, ref, shallowRef } from 'vue'
import type { RemoteRow, RemoteStart } from '../../../../shared/remote'
import type { RemoteMentionRef } from '../../../../shared/remote/mentions'
import { firstSteps, type StartProgress } from '../../../../shared/remote/start-steps'
import { textDigest } from '../../../../shared/util/text-digest'
import { cancelled } from '../api/outcome'
import { resumeStart, startSession, type StartProblem } from '../api/starts'
import type { StartDefaults } from '../defaults-store'
import { storedStart, storeStart, type KeptChoice, type KeptStart } from '../start-store'
import { choicePlace, choicesOf, forgetChoices, ideaPlace } from '../start/choice-place'
import { useConnection } from './use-connection'
import { startPlace } from './use-images'

type Order = Omit<RemoteStart, 'request'>
/** `order` darf den Rechner erst nach seinem Angebot fragen. */
type Asked = Order | (() => Promise<Order | StartProblem>)

/** Wo die Anhänge eines Formulars hängen können: am Formular selbst oder am Chat, bei dem es steht. */
const placesOf = (form: string): string[] => [startPlace(form), ...(form.startsWith('tree ') ? [form.slice(5)] : [])]

/** Zu welchem Formular ein Start gehört: der fortgesetzten Session, dem Pull Request oder, leer, „Neue Session“. */
const formOf = ({ source, folder }: Order): string => source?.session ?? (typeof folder === 'object' ? folder.pull : '')

/** Was außer dem Text mitgeht (`KeptStart`). */
function attachedOf({ images, files, mentions }: Order): KeptStart['attached'] {
  if (images?.length || files?.length) return 'files'
  return mentions?.length ? 'mentions' : undefined
}

/** Was von diesem Auftrag gewählt war, dort, wo es gewählt wurde; `idea`: das Projekt der Seite, wenn er als Idee begann. */
function sentChoices(
  order: Order,
  form: string,
  idea: string | undefined,
  settings: StartDefaults
): [string, KeptChoice][] {
  const { provider, model, effort, profile, folder, project, source } = order
  const choice: KeptChoice = {
    ...{ provider, model, effort, profile, settings },
    ...(typeof folder === 'string' && folder !== 'branch' && { folder }),
    ...(source && { parts: source.parts })
  }
  if (form || idea === undefined) return [[choicePlace(form, project, false), choice]]
  return [
    [choicePlace(form, project, true), choice],
    [ideaPlace(idea), { project }]
  ]
}

/**
 * `sentFrom`: Eingabefelder, deren Anhänge mitgingen. `linked`: ob die Session mit ihrem Pull Request verknüpft ist; ohne Pull Request immer. `lost`: Diese Einträge aus Minimap,
 * die an einem dieser Eingabefelder hängen, gibt es nicht mehr.
 */
export function useNewSession(
  done: (row: RemoteRow, linked: boolean, sentFrom: string[]) => void,
  kept: { orders: [string, string][]; choices: [string, KeptChoice][] } = { orders: [], choices: [] },
  lost: (places: string[], missing: readonly RemoteMentionRef[]) => void = () => {},
  /** Das Projekt der Seite, solange dort „Neue Idee“ offen steht. */
  idea: () => string | undefined = () => undefined,
  settings: () => StartDefaults = () => ({})
) {
  const { send } = useConnection()
  /** Die nicht abgeschickten Aufträge je Formular, anfangs die von vor dem Neuladen. */
  const drafts = reactive(new Map<string, string>(kept.orders))
  /** Was dazu gewählt ist, je Formular und Projekt (`start/choice-place.ts`); ohne Eintrag gelten die Vorgaben. */
  const choices = reactive(new Map<string, KeptChoice>(kept.choices))
  /** Das Formular, dessen Anhänge das Neuladen nicht überstanden. */
  const unattached = ref<string>()
  /** Das Formular des letzten Starts. */
  const form = ref('')
  const starting = ref(false)
  /** Der laufende Start soll enden; bis der Rechner aufgeräumt hat, läuft er noch. */
  const stopping = ref(false)
  const problem = shallowRef<StartProblem>()
  /** Die Schritte des letzten Starts; `since`: seit wann der laufende dauert, nach `performance.now()`. */
  const progress = shallowRef<StartProgress & { since: number }>()
  /** Das Formular eines zweiten Starts, der auf den ersten warten muss. */
  const refused = ref<string>()
  /** Der letzte Start, für „Erneut versuchen“. */
  let last: { order: Asked; of: string | undefined } | undefined
  /** Ein Aufruf mit offenem Ausgang: Derselbe Auftrag fragt mit derselben Kennung nach, statt neu zu beginnen. */
  let open: KeptStart | undefined
  /** Die Kennung des laufenden Starts, sobald der Rechner von ihr wissen kann. */
  let asked: string | undefined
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
    stopping.value = false
    asked = undefined
    refused.value = undefined
  }
  /** Nur derselbe Auftrag samt Auswahl und Anhängen, auch nach dem Neuladen: Sonst ginge still verloren, was neu ist. */
  const known = (print: string): string | undefined => (open?.print === print ? open.request : undefined)
  /** Der Ausgang steht fest, oder er bleibt offen und dieselbe Kennung klärt ihn. */
  function settle(problemNow?: StartProblem): void {
    finish()
    if (problemNow?.reason !== 'unconfirmed') {
      open = undefined
      storeStart()
    }
    const stopped = problemNow?.reason === 'cancelled'
    problem.value = stopped ? undefined : problemNow
    if (stopped) progress.value = undefined
  }

  /** Ein neuer Start aus dem Formular `at`; die Rückgabe sagt später, ob es noch der letzte ist. */
  function opens(at: string, order?: Order): number {
    starting.value = true
    problem.value = undefined
    progress.value = undefined
    unattached.value = undefined
    form.value = at
    begins(order)
    return ++run
  }
  function forgetForm(at: string): void {
    drafts.delete(at)
    forgetChoices(choices, at)
  }
  /** Leert das Formular eines angekommenen Auftrags; die Rückgabe sind die Eingabefelder, deren Anhänge mitgingen. */
  function leaves(order: Order, of: string | undefined): string[] {
    // Chat und Mindmap teilen sich ein Formular: Ein Text, der nicht mitging, bleibt stehen.
    if (of === undefined || drafts.get(of)?.trim() === order.prompt) forgetForm(form.value)
    return attachedOf(order) ? placesOf(form.value) : []
  }

  /** `true`: Der Chat hat begonnen. `of`: das Formular, wenn der Auftrag es nicht nennt. */
  async function start(order: Asked, of?: string): Promise<boolean> {
    const at = of ?? (typeof order === 'function' ? '' : formOf(order))
    if (starting.value) {
      refused.value = at
      return false
    }
    last = { order, of }
    const named = idea()
    const own = opens(at, typeof order === 'function' ? undefined : order)
    const wanted = typeof order === 'function' ? await order() : order
    if (own !== run) return false
    if ('reason' in wanted) {
      finish()
      problem.value = wanted
      return false
    }
    begins(wanted)
    const print = textDigest(JSON.stringify(wanted))
    const request = known(print) ?? crypto.randomUUID()
    asked = request
    // Ein Zweig entsteht ohne Formular: Für ihn gelten immer die Vorgaben.
    const sent = of === undefined ? sentChoices(wanted, at, named, settings()) : []
    open = {
      ...{ request, form: at, prompt: wanted.prompt, print, attached: attachedOf(wanted) },
      // Was davon selbst gewählt war, steht schon am Formular.
      choices: [
        ...new Map([
          ...choicesOf(choices, at),
          ...sent.map(([place, one]) => [place, { ...choices.get(place), ...one }] as const)
        ])
      ],
      idea: !at && named !== undefined ? true : undefined
    }
    storeStart(open)
    const result = await startSession(send, { ...wanted, request }, (next) => {
      if (own === run) show(next)
    })
    if (own !== run) return false
    settle('row' in result ? undefined : result)
    if ('row' in result) {
      done(result.row, !result.unlinked, leaves(wanted, of))
      return true
    }
    // Auch ohne Neuladen: Fehlt später etwas davon, fragt das Formular, statt etwas anderes zu nehmen.
    for (const [place, one] of sent) choices.set(place, { ...choices.get(place), ...one })
    if (result.missing) lost(placesOf(form.value), result.missing)
    return false
  }

  /** Wartet auf den Start von vor dem Neuladen, ohne ihn noch einmal zu beginnen. */
  async function resume(): Promise<void> {
    const left = storedStart()
    if (!left || starting.value) return
    const own = ++run
    open = left
    asked = left.request
    form.value = left.form
    const isGone = left.attached === 'files' || (left.attached === 'mentions' && !drafts.has(left.form))
    if (!drafts.has(left.form)) drafts.set(left.form, left.prompt)
    // Was seitdem anders gewählt ist, gilt weiter.
    for (const [place, choice] of left.choices) choices.set(place, { ...choice, ...choices.get(place) })
    starting.value = true
    const result = await resumeStart(send, left.request, (next) => {
      if (own === run) show(next)
    })
    if (own !== run) return
    settle('row' in result ? undefined : result)
    if (!('row' in result)) {
      if (isGone) unattached.value = left.form
      return
    }
    if (drafts.get(left.form)?.trim() === left.prompt) forgetForm(left.form)
    done(result.row, !result.unlinked, placesOf(left.form))
  }

  /** Bricht den laufenden Start ab. Ist der Auftrag schon beim Agenten, geht der Chat trotzdem auf. */
  async function cancel(): Promise<void> {
    if (!starting.value || stopping.value) return
    const own = run
    if (!asked) {
      run++
      return settle({ reason: 'cancelled' })
    }
    stopping.value = true
    await cancelled(send, asked, () => own === run && starting.value)
  }

  /** Vergisst alles, etwa wenn das Gerät nicht mehr gekoppelt ist. */
  function reset(): void {
    run++
    open = undefined
    storeStart()
    last = undefined
    finish()
    progress.value = undefined
    problem.value = undefined
    drafts.clear()
    choices.clear()
    unattached.value = undefined
  }
  const again = async (): Promise<boolean> => !!last && start(last.order, last.of)
  return {
    ...{ drafts, choices, unattached, form, starting, stopping, progress, problem, refused },
    ...{ start, again, resume, cancel, reset }
  }
}
