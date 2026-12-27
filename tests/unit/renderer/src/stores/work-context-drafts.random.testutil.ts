/**
 * Zufällige Abläufe mit Entwürfen zu Arbeitsständen (native-agent-sessions/105), vom Store zweier Fenster bis zum echten
 * Bestand in SQLite: tippen, sichern, bestätigen, übernehmen, wiederherstellen und verwerfen, mit langsamen und verlorenen
 * Antworten. Derselbe Startwert ergibt denselben Ablauf. Danach bestätigen beide Fenster, was noch offen ist; dann muss jeder
 * getippte Text da sein, den niemand verworfen hat.
 */
import { createPinia, setActivePinia } from 'pinia'
import { vi } from 'vitest'
import { contract } from '@src/shared/contract'
import type { WorkContextDraftState } from '@src/shared/work-contexts/entries'
import { workContextClient } from '@src/main/ports/work-context-store'
import { useWorkContextDraftsStore } from '@src/renderer/src/stores/work-context-drafts'
import { fakeApi } from '../../../api-module'

/**
 * Startwerte, bei denen Verwerfen Text verliert: Es löscht die Zeile auch, wenn darin inzwischen mehr steht, als dieses Fenster
 * offen hatte (oberflaechen-architektur/85). `randomDrafts` nennt ihn unter `discarded`, sonst wäre er unter `lost`.
 */
export const LOST_BY_DISCARD = [31543, 32187, 32895, 33574, 50358, 51638, 52487, 52934, 53511] as const

/** Startwerte, bei denen frühere Fassungen des Stores bestätigten Text wieder entfernten. */
export const REMOVED_BEFORE = [32569] as const

const STEPS = 32
/** Jeder Ablauf beginnt zur selben Zeit. */
const START = Date.parse('2026-12-27T10:00:00Z')
const FIRST_ENTRY = '5d0f2a52-35a1-4d5e-9a3b-2f4f0b0c1a01'

type Drafts = ReturnType<typeof useWorkContextDraftsStore>
type Texts = Pick<WorkContextDraftState, 'changes'>

export interface RandomResult {
  /** Der Ablauf, je Schritt das Fenster und was es tat. */
  trail: string
  /** Getippt, nie bestätigt und nirgends mehr zu finden. */
  lost: string[]
  /** Wie `lost`, aber ein Verwerfen löschte eine Zeile, in der es stand, ohne dass das Fenster es zeigte (85). */
  discarded: string[]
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

function valueOf<T>(reply: { value: T } | { reason: string }): T {
  if ('reason' in reply) throw new Error(reply.reason)
  return reply.value
}

/** Gleichverteilt in [0, 1), aus `seed` immer dieselbe Folge. */
function numbers(seed: number) {
  let state = seed * 7919
  return () => ((state = (state * 1103515245 + 12345) & 0x7fffffff) >> 8) / 0x7fffff
}

/** Der echte Bestand hinter einer Leitung, die zögert und Antworten verliert; er arbeitet Anfragen der Reihe nach ab. */
async function world(random: () => number, faults: number) {
  // Als Name geladen: Das Modul gehört zum Hauptprozess, und seine Typen kennt die Prüfung der Oberfläche nicht.
  const { workContextDatabase } = await vi.importActual<{
    workContextDatabase: (path: string) => (request: unknown) => unknown
  }>('@src/main/adapters/sqlite/work-context-worker')
  const execute = workContextDatabase(':memory:')
  const store = workContextClient(
    async (request) => execute(structuredClone(request)) as never,
    () => Date.now()
  )
  const place = { kind: 'git', path: '/a/main', folder: 'f-a', anchor: 'g-a', anchorPath: '/a/main/.git' }
  const binding = valueOf(await store.bind(place as never))
  if (binding.kind !== 'bound') throw new Error('Projekt nicht zugeordnet')
  const { projectId } = binding
  const { id } = valueOf(
    await store.create(projectId, {
      operationId: crypto.randomUUID(),
      title: 'S',
      entries: [{ id: FIRST_ENTRY, section: 'notes', text: 'Ziel' }],
      provenance: { origin: 'user' }
    } as never)
  )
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
  const { saveDraft, update, drafts, discardDraft } = contract.workContexts
  api.answer(saveDraft, ({ draft }) => wired(() => store.saveDraft(projectId, id, draft as never)) as never)
  api.answer(
    update,
    ({ id: _id, ...change }) =>
      wired(() => store.update(projectId, id, { ...change, provenance: { origin: 'user' } } as never), true) as never
  )
  api.answer(drafts, () => wired(() => store.drafts(projectId, id)) as never)
  api.answer(discardDraft, ({ draftId }) => wired(() => store.discardDraft(projectId, id, draftId)) as never)
  const rows = async () => valueOf(await store.drafts(projectId, id))
  const current = async () => valueOf(await store.read(projectId, id))
  /** Jeder Text, der je in einer bestätigten Fassung stand. */
  async function confirmed() {
    const texts = new Set<string>()
    for (let revision = 1; revision <= (await current()).revision; revision++)
      for (const { text } of valueOf(await store.revision(projectId, id, revision)).entries) texts.add(text)
    return texts
  }
  return { id, net, rows, current, confirmed }
}

function openWindow(): Drafts {
  setActivePinia(createPinia())
  return useWorkContextDraftsStore()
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
export async function randomDrafts(seed: number): Promise<RandomResult> {
  const ids = numberedIds()
  vi.setSystemTime(START)
  try {
    return await run(seed)
  } finally {
    ids.mockRestore()
  }
}

async function run(seed: number): Promise<RandomResult> {
  const random = numbers(seed)
  const hasTwo = seed % 8 >= 6
  const { id, net, rows, current, confirmed } = await world(random, seed % 2 === 0 ? 0.4 : 0)
  const windows = [openWindow(), openWindow()] as const
  const trail: string[] = []
  const pending: Promise<unknown>[] = []
  const typed = new Set<string>()
  const dropped = new Set<string>()
  const unseen = new Set<string>()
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
    for (const text of row ? textsOf([row]) : []) if (!own.includes(text)) unseen.add(text)
    pending.push(drafts.discard(id))
    return ' verwirft'
  }
  function save(drafts: Drafts) {
    pending.push(Promise.race([drafts.persist(id), new Promise((resolve) => setTimeout(resolve, 9000))]))
    return ' sichert'
  }
  async function step(drafts: Drafts): Promise<string> {
    const choice = random()
    if (choice < 0.32) return type(drafts)
    if (choice < 0.5) return confirm(drafts)
    if (choice < 0.8) return (pending.push(adoptAny(drafts)), ' übernimmt')
    if (choice < 0.85) return (pending.push(drafts.restore(id)), ' stellt wieder her')
    if (choice < 0.9) return discard(drafts)
    return choice < 0.95 ? save(drafts) : ' wartet'
  }

  for (let count = 0; count < STEPS; count++) {
    const at = hasTwo ? Math.floor(random() * 2) : 0
    trail.push(String(at + 1) + (await step(windows[at === 1 ? 1 : 0])))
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
    const ever = await confirmed()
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
    lost: [...lost].filter((text) => !unseen.has(text)),
    discarded: [...lost].filter((text) => unseen.has(text)),
    removed: [...removed],
    isStuck: windows.some(({ drafts }) => drafts[id] !== undefined)
  }
}
