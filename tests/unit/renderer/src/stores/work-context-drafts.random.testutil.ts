/**
 * Zufällige Abläufe mit Entwürfen zu Arbeitsständen (native-agent-sessions/105), vom Store zweier Fenster bis zum echten
 * Bestand in SQLite: tippen, sichern, bestätigen, übernehmen, wiederherstellen und verwerfen, mit langsamen und verlorenen
 * Antworten, auf Wunsch auch mit Fenstern, die schließen und neu öffnen oder deren Seite ohne Rückfrage endet. Derselbe
 * Startwert ergibt denselben Ablauf. Danach bestätigen beide Fenster, was noch offen ist; dann muss jeder getippte Text da
 * sein, außer ein Fenster zeigte ihn und verwarf ihn (118).
 */
import { createPinia, setActivePinia } from 'pinia'
import { vi } from 'vitest'
import { contract } from '@src/shared/contract'
import type { WorkContextDraftState } from '@src/shared/work-contexts/entries'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useWorkContextDraftsStore } from '@src/renderer/src/stores/work-context-drafts'
import { workContextStock } from '@tests/support/work-context-stock'
import { fakeApi } from '../../../api-module'

/** Startwerte, bei denen Verwerfen früher Text löschte, den nur ein anderes Fenster gezeigt hatte (118). */
export const LOST_BY_DISCARD_BEFORE = [31543, 33574, 51638, 52934, 32187, 32895, 50358, 52487, 53511] as const

/** Ebenso mit Fenstern, die schließen (`closes`), auch zwischen dem Nachsehen und dem Ende der Seite. */
export const LOST_BY_DISCARD_CLOSING_BEFORE = [1273, 2551, 800646, 805711, 801622] as const

/** Startwerte mit `closes`, bei denen eine frühere Fassung beim Schließen Text verlor, den nur noch dieses Fenster hatte. */
export const LOST_BY_CLOSING_BEFORE = [871, 2286] as const

/** Startwerte, bei denen frühere Fassungen des Stores bestätigten Text wieder entfernten. */
export const REMOVED_BEFORE = [31038, 31654, 32569, 32942] as const

const STEPS = 32
/** Jeder Ablauf beginnt zur selben Zeit. */
const START = Date.parse('2026-12-27T10:00:00Z')

type Drafts = ReturnType<typeof useWorkContextDraftsStore>
type Texts = Pick<WorkContextDraftState, 'changes'>

export interface RandomResult {
  /** Der Ablauf, je Schritt das Fenster und was es tat. */
  trail: string
  /** Getippt, nie bestätigt, nirgends mehr zu finden, und kein Fenster verwarf es, während es das zeigte. */
  lost: string[]
  /** Einmal bestätigt und danach ohne Zutun des Nutzers wieder fort. */
  removed: string[]
  /** Ein Fenster bekam seinen Rest nicht bestätigt. */
  isStuck: boolean
}

const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms)

/** Lässt die Zeit laufen, bis `work` fertig ist. */
async function finished<T>(work: Promise<T>, limit: number): Promise<T> {
  let isDone = false
  void work.then(() => (isDone = true))
  for (let waited = 0; waited < limit && !isDone; waited += 50) await pass(50)
  if (!isDone) throw new Error('Der Ablauf hängt')
  return work
}

const textsOf = (drafts: readonly Texts[]) =>
  drafts.flatMap(({ changes }) => changes.flatMap((change) => (change.kind === 'add' ? [change.entry.text] : [])))

/** Gleichverteilt in [0, 1), aus `seed` immer dieselbe Folge. */
function numbers(seed: number) {
  let state = seed * 7919
  return () => ((state = (state * 1103515245 + 12345) & 0x7fffffff) >> 8) / 0x7fffff
}

/**
 * Was Fenster zum Schluss tun: nie schließen (`false`), wie der Nutzer schließen (`true`), oder die Seite endet ohne
 * Rückfrage (`abrupt`), und keine Antwort erreicht sie mehr.
 */
export type Leaving = boolean | 'abrupt'

/** Eine Seite, solange sie lebt; `ended` erfüllt sich mit ihrem Ende. */
interface Page {
  isEnded: boolean
  ended: Promise<void>
  end: () => void
}
function newPage(): Page {
  const page: Page = { isEnded: false, ended: Promise.resolve(), end: () => {} }
  page.ended = new Promise((resolve) => (page.end = () => ((page.isEnded = true), resolve())))
  return page
}
/** Der Teil von `AsyncLocalStorage`, den die Probe braucht; die Typprüfung der Oberfläche kennt Node nicht. */
interface Current {
  run<T>(page: Page, work: () => T): T
  getStore(): Page | undefined
}
/** Merkt über Wartezeiten und Antworten hinweg, welche Seite handelt: Alle Fenster teilen sich eine Fake-API. */
async function currentPage() {
  const { AsyncLocalStorage } = await vi.importActual<{
    AsyncLocalStorage: (new () => Current) & { bind<F>(work: F): F }
  }>('node:async_hooks')
  const current = new AsyncLocalStorage()
  const later = globalThis.setTimeout
  // Kein Spion: Den stellt Vitest nach der Datei noch einmal zurück, hier auf die falsche Uhr, und die nächste Datei im selben
  // Worker wartete darauf vergeblich.
  globalThis.setTimeout = ((work: () => void, ms?: number) => {
    const page = current.getStore()
    return later(
      AsyncLocalStorage.bind(() => void (page?.isEnded || work())),
      ms
    )
  }) as typeof setTimeout
  return { current, restore: () => void (globalThis.setTimeout = later) }
}

/** Der echte Bestand hinter einer Leitung, die zögert und Antworten verliert; er arbeitet Anfragen der Reihe nach ab. */
async function world(random: () => number, faults: number) {
  const { id, store, projectId, provenance, ...stock } = await workContextStock()
  const net = { faults }
  let last = 0
  async function wired<T>(run: () => Promise<T>, canFail = false): Promise<T | { reason: 'storage' }> {
    const isLost = canFail && random() < net.faults
    const isBefore = isLost && random() < 0.5
    const reply = isBefore ? undefined : await run()
    const due = Math.max(last, Date.now() + (random() < 0.2 ? 3500 : Math.floor(random() * 500)))
    last = due
    // Endet die Seite vorher, läuft diese Wartezeit nie ab: Die Antwort erreicht niemanden mehr.
    await new Promise((resolve) => setTimeout(resolve, due - Date.now()))
    return isLost || reply === undefined ? { reason: 'storage' } : structuredClone(reply)
  }
  const api = fakeApi()
  const { read, saveDraft, update, drafts, discardDraft } = contract.workContexts
  api.answer(read, () => wired(() => store.read(projectId, id)))
  api.answer(saveDraft, ({ draft }) => wired(() => store.saveDraft(projectId, id, draft)))
  api.answer(update, ({ id: _id, ...change }) =>
    wired(() => store.update(projectId, id, { ...change, provenance }), true)
  )
  api.answer(drafts, () => wired(() => store.drafts(projectId, id)))
  api.answer(discardDraft, ({ draftId, draftSaved }) =>
    wired(() => store.discardDraft(projectId, id, draftId, draftSaved))
  )
  return { id, net, ...stock }
}

/** Je Fenster die Rückfragen, die es zeigt. */
const editingOf = new WeakMap<Drafts, ReturnType<typeof useEditingStore>>()

function openWindow(): Drafts {
  setActivePinia(createPinia())
  const drafts = useWorkContextDraftsStore()
  editingOf.set(drafts, useEditingStore())
  return drafts
}

/** Kennungen in fester Folge: Bei gleicher Zeit ordnet der Bestand die Entwürfe nach ihnen. */
function numberedIds() {
  let count = 0
  return vi.spyOn(crypto, 'randomUUID').mockImplementation(() => {
    count++
    // Verstreut wie echte, aber je Startwert dieselben.
    const head = (Math.imul(count, 0x9e3779b1) >>> 0).toString(16).padStart(8, '0')
    return `${head}-0000-4000-8000-${String(count).padStart(12, '0')}`
  })
}

/** Ein Ablauf; braucht `vi.useFakeTimers()`. Gerade Startwerte verlieren Antworten, jeder vierte nutzt zwei Fenster. */
export async function randomDrafts(seed: number, closes: Leaving = false): Promise<RandomResult> {
  const ids = numberedIds()
  vi.setSystemTime(START)
  const { current, restore } = await currentPage()
  try {
    return await run(seed, closes, current)
  } finally {
    restore()
    ids.mockRestore()
  }
}

async function run(seed: number, closes: Leaving, pages: Current): Promise<RandomResult> {
  const random = numbers(seed)
  const hasTwo = seed % 8 >= 6
  const { id, net, rows, current, everConfirmed } = await world(random, seed % 2 === 0 ? 0.4 : 0)
  const windows = [openWindow(), openWindow()]
  const trail: string[] = []
  const pageOf = new Map(windows.map((drafts) => [drafts, newPage()]))
  const pending: Promise<unknown>[] = []
  /** Wartet am Schluss auf `work`, außer seine Seite endet vorher. */
  const later = (drafts: Drafts, work: Promise<unknown>) =>
    pending.push(Promise.race([work, pageOf.get(drafts)!.ended]))
  const typed = new Set<string>()
  const dropped = new Set<string>()
  const openIn = ({ drafts }: Drafts) => (drafts[id] ? textsOf([drafts[id]]) : [])

  function type(drafts: Drafts) {
    const text = 't' + String(typed.size + 1)
    typed.add(text)
    drafts.change(id, 1, { kind: 'add', entry: { id: crypto.randomUUID(), section: 'notes', text } })
    return '+' + text
  }
  function confirm(drafts: Drafts) {
    later(drafts, drafts.commit(id))
    if (random() >= 0.3) return '!'
    later(drafts, drafts.commit(id))
    return '!!'
  }
  async function adoptAny(drafts: Drafts) {
    const others = ((await drafts.loadStored(id)) ?? []).filter((row) => row.id !== drafts.drafts[id]?.id)
    const chosen = others.length > 0 ? others[Math.floor(random() * others.length)] : undefined
    if (chosen) await drafts.adopt(id, chosen.id)
  }
  function discard(drafts: Drafts) {
    // Nur was dieses Fenster zeigt, verwirft der Nutzer; steht im Bestand mehr, muss es bleiben.
    for (const text of openIn(drafts)) dropped.add(text)
    later(drafts, drafts.discard(id))
    return ' verwirft'
  }
  function save(drafts: Drafts) {
    later(drafts, Promise.race([drafts.persist(id), new Promise((resolve) => setTimeout(resolve, 9000))]))
    return ' sichert'
  }
  /** Schließt das Fenster wie der Nutzer: Fragt es, versucht er es noch einmal. An seiner Stelle öffnet ein neues. */
  function close(drafts: Drafts) {
    const editing = editingOf.get(drafts)!
    const answer = setInterval(() => editing.asking?.resolve('retry'), 100)
    later(
      drafts,
      drafts.confirmLeave().then((isAllowed) => {
        clearInterval(answer)
        if (isAllowed) drafts.leave()
      })
    )
    replace(drafts)
    return ' schließt'
  }
  /** Die Seite endet, ohne zu fragen: Was sie jetzt noch schickt, kommt an; danach hört und tut sie nichts mehr. */
  async function end(drafts: Drafts) {
    drafts.leave()
    for (let turn = 0; turn < 20; turn++) await Promise.resolve()
    pageOf.get(drafts)!.end()
    replace(drafts)
    return ' endet'
  }
  function replace(drafts: Drafts) {
    const next = openWindow()
    pageOf.set(next, newPage())
    windows[windows.indexOf(drafts)] = next
  }
  async function step(drafts: Drafts): Promise<string> {
    const choice = random()
    if (choice < 0.32) return type(drafts)
    if (choice < 0.5) return confirm(drafts)
    if (choice < 0.8) return (later(drafts, adoptAny(drafts)), ' übernimmt')
    if (choice < 0.85) return (later(drafts, drafts.restore(id)), ' stellt wieder her')
    if (choice < 0.9) return discard(drafts)
    if (choice < 0.95) return save(drafts)
    if (closes === 'abrupt') return end(drafts)
    return closes ? close(drafts) : ' wartet'
  }

  for (let count = 0; count < STEPS; count++) {
    const at = hasTwo ? Math.floor(random() * 2) : 0
    const drafts = windows[at]!
    trail.push(String(at + 1) + (await pages.run(pageOf.get(drafts)!, () => step(drafts))))
    await pass(Math.floor(random() * 600))
  }
  await finished(Promise.all(pending), 90_000)
  await pass(5000)
  net.faults = 0

  const lost = new Set<string>()
  const removed = new Set<string>()
  async function look() {
    const shown = [...(await current()).entries.map(({ text }) => text), ...textsOf(await rows())]
    const here = new Set([...shown, ...windows.flatMap(openIn)])
    const ever = await everConfirmed()
    for (const text of typed) if (!here.has(text) && !dropped.has(text)) (ever.has(text) ? removed : lost).add(text)
  }
  await look()
  for (const drafts of windows)
    for (let tries = 0; tries < 4 && drafts.drafts[id]; tries++) {
      await finished(drafts.commit(id), 30_000)
      await pass(4000)
    }
  await look()
  return {
    trail: trail.join(', '),
    lost: [...lost],
    removed: [...removed],
    isStuck: windows.some(({ drafts }) => drafts[id] !== undefined)
  }
}
