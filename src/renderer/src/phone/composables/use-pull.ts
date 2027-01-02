/**
 * Die Einzelheiten eines geöffneten Pull Requests: erst, was der Rechner sofort hat, dann der volle Stand. Danach fragt die
 * Seite immer wieder, was auf dem Rechner steht, damit der Fortschritt mitläuft (remote-control/531); die Plattform fragt
 * sie dafür nicht. Lebt so lange wie seine Ansicht; wer sie verlässt, bricht das Laden ab.
 */
import { computed, onScopeDispose, ref, shallowRef, watch } from 'vue'
import type { RemotePullView } from '../../../../shared/remote/pulls'
import { readPull, readPullAtOnce } from '../api/pulls'
import { useConnection } from './use-connection'
import { useRepeat } from './use-repeat'
import { useReturn } from './use-return'
import { useSureGone } from './use-sure-gone'

/** Dateien, die für die Antwort zu spät kamen, lädt der Rechner weiter: So oft und in diesem Abstand fragt die Seite nach. */
const LATE_FILES = { times: 3, ms: 5_000 }
/** Wie die Liste. */
const CONTENT_MS = 15_000
/** `shown` mit Zeile, Beschreibung und Tickets aus `read`. Was die Plattform nannte, bleibt stehen. */
function withContent(shown: RemotePullView, { row, view }: RemotePullView): RemotePullView {
  const { description, descriptionCut, tickets, branch, base, assignees } = view
  const { descriptionCut: _cut, ...before } = shown.view
  const content = { description, ...(descriptionCut && { descriptionCut }), tickets, branch, base, assignees }
  return { ...shown, row, view: { ...before, ...content } }
}
const lacksFiles = ({ view }: RemotePullView): boolean =>
  view.problem === 'unavailable' && !!view.checks && !!view.comments && !view.files

export function usePull(id: string, gone: () => void) {
  const { send, online, cut } = useConnection()
  const answer = shallowRef<RemotePullView>()
  const loading = ref(false)
  /** Der letzte Versuch brachte nichts; Gelesenes bleibt stehen. */
  const failed = ref(false)
  const left = new AbortController()
  let asked = 0
  /** Die stillen Fragen der Reihe nach, und welche davon zuletzt etwas zeigte. */
  let looks = 0
  let seen = 0
  let again: ReturnType<typeof setTimeout> | undefined

  /** Übernimmt eine Antwort; `true`, wenn damit nichts mehr aussteht. */
  async function take(ask: typeof readPull): Promise<boolean> {
    const read = await ask(send, id, left.signal)
    if (left.signal.aborted) return true
    if ('row' in read) answer.value = read
    const isGone = 'reason' in read && read.reason === 'gone'
    failed.value = 'reason' in read && ask === readPull && !isGone
    if (isGone) missing()
    else if ('row' in read) {
      found()
      if (ask === readPull) askForFiles(read)
    }
    return isGone || ('row' in read && !read.pending)
  }
  function askForFiles(read: RemotePullView): void {
    clearTimeout(again)
    if (!lacksFiles(read)) asked = 0
    else if (asked++ < LATE_FILES.times) again = setTimeout(() => void load(), LATE_FILES.ms)
  }
  async function reading(work: () => Promise<unknown>): Promise<void> {
    if (loading.value) return
    loading.value = true
    await work()
    if (!left.signal.aborted) loading.value = false
  }
  const load = (): Promise<void> => reading(() => take(readPull))

  /** Still, auch während die Plattform noch antwortet: Weder das Laden noch ein Fehlschlag ist zu sehen. */
  async function lookAgain(): Promise<void> {
    if (!answer.value) return
    const mine = ++looks
    const read = await readPullAtOnce(send, id, left.signal)
    // Eine frühere Frage kann später antworten, etwa eine von vor dem Verknüpfen: Es gilt die jüngste.
    if (left.signal.aborted || mine < seen) return
    seen = mine
    if ('row' in read) answer.value = withContent(answer.value, read)
    else if (read.reason === 'gone') missing()
  }

  const { missing, found } = useSureGone(gone, load)
  void reading(async () => (await take(readPullAtOnce)) || take(readPull))
  useReturn(() => void load())
  useRepeat(
    () => !!answer.value,
    () => CONTENT_MS,
    lookAgain
  )
  // Woran es lag, ist vorbei: Es lädt, ohne erst den Fehlschlag zu nennen.
  watch(online, (now) => {
    if (!now || !failed.value) return
    failed.value = false
    void load()
  })
  onScopeDispose(() => {
    clearTimeout(again)
    left.abort()
  })
  /** Es lädt, oder es lädt weiter, sobald der Rechner wieder antwortet. */
  const awaited = computed(() => loading.value || (failed.value && cut.value))
  return { answer, loading, awaited, failed, load, lookAgain }
}
