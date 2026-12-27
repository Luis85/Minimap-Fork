/**
 * Zufällige Abläufe mit Entwürfen zu Arbeitsständen (native-agent-sessions/105), vom Store zweier Fenster bis zum echten
 * Bestand in SQLite: tippen, sichern, bestätigen, übernehmen, wiederherstellen und verwerfen, mit langsamen und verlorenen
 * Antworten, auf Wunsch auch mit Fenstern, die schließen und neu öffnen. Derselbe Startwert ergibt denselben Ablauf. Danach bestätigen beide Fenster, was noch offen ist; dann muss jeder
 * getippte Text da sein, den niemand verworfen hat.
 */
import { createPinia, setActivePinia } from 'pinia'
import { vi } from 'vitest'
import { contract } from '@src/shared/contract'
import type { WorkContextDraftState } from '@src/shared/work-contexts/entries'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useWorkContextDraftsStore } from '@src/renderer/src/stores/work-context-drafts'
import { workContextStock } from '@tests/support/work-context-stock'
import { fakeApi } from '../../../api-module'

/**
 * Startwerte, bei denen Verwerfen Text verliert: Es löscht die Zeile auch, wenn darin inzwischen mehr steht, als dieses Fenster
 * offen hatte (oberflaechen-architektur/85). `randomDrafts` nennt ihn unter `discarded`, sonst wäre er unter `lost`.
 * Ist der Fehler behoben, verlangt der Test, dass die Liste leer wird.
 */
export const LOST_BY_DISCARD = [31543, 33574, 51638, 52934] as const

/** Ebenso mit Fenstern, die schließen (`closes`). */
export const LOST_BY_DISCARD_CLOSING = [2551] as const

/** Startwerte mit `closes`, bei denen ein Fenster eine Zeile verwarf, die ein anderes, gerade schließendes noch zeigte. */
export const LOST_WHILE_CLOSING = [1273] as const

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
  /** Getippt, nie bestätigt und nirgends mehr zu finden. */
  lost: string[]
  /** Wie `lost`, aber ein Verwerfen löschte eine Zeile, in der es stand, ohne dass das Fenster es zeigte (85). */
  discarded: string[]
  /** Wie `discarded`, aber ein gerade schließendes Fenster zeigte es noch: verworfen zwischen Nachsehen und Ende. */
  whileClosing: string[]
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
  api.answer(discardDraft, ({ draftId }) => wired(() => store.discardDraft(projectId, id, draftId)))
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
export async function randomDrafts(seed: number, closes = false): Promise<RandomResult> {
  const ids = numberedIds()
  vi.setSystemTime(START)
  try {
    return await run(seed, closes)
  } finally {
    ids.mockRestore()
  }
}

async function run(seed: number, closes: boolean): Promise<RandomResult> {
  const random = numbers(seed)
  const hasTwo = seed % 8 >= 6
  const { id, net, rows, current, everConfirmed } = await world(random, seed % 2 === 0 ? 0.4 : 0)
  const windows = [openWindow(), openWindow()]
  const trail: string[] = []
  const pending: Promise<unknown>[] = []
  const typed = new Set<string>()
  const dropped = new Set<string>()
  const unseen = new Set<string>()
  /** Die Fenster, die gerade schließen, und was jemand verwarf, während nur noch sie es zeigten. */
  const closing = new Set<Drafts>()
  const late = new Set<string>()
  const openIn = ({ drafts }: Drafts) => (drafts[id] ? textsOf([drafts[id]]) : [])

  function type(drafts: Drafts) {
    const text = 't' + String(typed.size + 1)
    typed.add(text)
    drafts.change(id, 1, { kind: 'add', entry: { id: crypto.randomUUID(), section: 'notes', text } })
    return '+' + text
  }
  function confirm(drafts: Drafts) {
    pending.push(drafts.commit(id))
    if (random() >= 0.3) return '!'
    pending.push(drafts.commit(id))
    return '!!'
  }
  async function adoptAny(drafts: Drafts) {
    const others = ((await drafts.loadStored(id)) ?? []).filter((row) => row.id !== drafts.drafts[id]?.id)
    const chosen = others.length > 0 ? others[Math.floor(random() * others.length)] : undefined
    if (chosen) await drafts.adopt(id, chosen.id)
  }
  async function discard(drafts: Drafts) {
    const own = openIn(drafts)
    const row = (await rows()).find((one) => one.id === drafts.drafts[id]?.id)
    for (const text of own) dropped.add(text)
    // Zeigt ein anderes Fenster den Text noch, muss er bleiben: Dann ist nicht das Verwerfen schuld.
    const shown = new Set(windows.flatMap(openIn))
    const leaving = new Set([...closing].flatMap(openIn))
    for (const text of row ? textsOf([row]) : []) if (!shown.has(text)) (leaving.has(text) ? late : unseen).add(text)
    pending.push(drafts.discard(id))
    return ' verwirft'
  }
  function save(drafts: Drafts) {
    pending.push(Promise.race([drafts.persist(id), new Promise((resolve) => setTimeout(resolve, 9000))]))
    return ' sichert'
  }
  /** Schließt das Fenster wie der Nutzer: Fragt es, versucht er es noch einmal. An seiner Stelle öffnet ein neues. */
  function close(drafts: Drafts) {
    const old = windows.indexOf(drafts)
    const editing = editingOf.get(drafts)!
    closing.add(drafts)
    const answer = setInterval(() => editing.asking?.resolve('retry'), 100)
    pending.push(
      drafts.confirmLeave().then((isAllowed) => {
        clearInterval(answer)
        closing.delete(drafts)
        if (isAllowed) drafts.leave()
      })
    )
    windows[old] = openWindow()
    return ' schließt'
  }
  async function step(drafts: Drafts): Promise<string> {
    const choice = random()
    if (choice < 0.32) return type(drafts)
    if (choice < 0.5) return confirm(drafts)
    if (choice < 0.8) return (pending.push(adoptAny(drafts)), ' übernimmt')
    if (choice < 0.85) return (pending.push(drafts.restore(id)), ' stellt wieder her')
    if (choice < 0.9) return discard(drafts)
    if (choice < 0.95) return save(drafts)
    return closes ? close(drafts) : ' wartet'
  }

  for (let count = 0; count < STEPS; count++) {
    const at = hasTwo ? Math.floor(random() * 2) : 0
    trail.push(String(at + 1) + (await step(windows[at]!)))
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
    lost: [...lost].filter((text) => !unseen.has(text) && !late.has(text)),
    discarded: [...lost].filter((text) => unseen.has(text) && !late.has(text)),
    whileClosing: [...lost].filter((text) => late.has(text)),
    removed: [...removed],
    isStuck: windows.some(({ drafts }) => drafts[id] !== undefined)
  }
}
