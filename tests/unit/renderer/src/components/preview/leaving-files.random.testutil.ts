/**
 * Zufällige Abläufe beim Schließen geänderter Dateien (dateien/98), mit echten Stores, Tabs und dem echten Stand der
 * Vorschau (`usePreviewFeed`), ohne DOM: tippen, sichern, Tab wechseln, auf allen Wegen schließen und wieder öffnen,
 * „Automatisch speichern“ umschalten, langsames, scheiterndes und stummes Schreiben, fremde Änderungen, Antworten zu
 * beliebiger Zeit. Derselbe Startwert ergibt denselben Ablauf.
 * Danach muss der zuletzt getippte Text jeder Datei in ihr stehen, ungespeichert im offenen Feld, oder der Nutzer hat ihn
 * ausdrücklich verworfen. Verworfener Text eines geschlossenen Tabs kommt nie wieder.
 */
import { createPinia, setActivePinia } from 'pinia'
import { vi } from 'vitest'
import { effectScope, type EffectScope } from 'vue'
import type { FileSaveResult } from '@src/shared/explorer'
import type { PaneId } from '@src/shared/pane'
import { panes as panesOf } from '@src/renderer/src/frame/layout'
import { usePreviewFeed } from '@src/renderer/src/composables/use-preview-feed'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useViewOpenStore } from '@src/renderer/src/stores/view-open'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { createFakeApi, type FakeApi } from '@tests/unit/fake-api'
import { useFakeApi } from '@tests/unit/api-module'
import { createDisk } from './preview-disk.testutil'

const STEPS = 30
const PATHS = ['a.txt', 'b.txt', 'c.txt'] as const
type Path = (typeof PATHS)[number]

export interface RandomResult {
  /** Der Ablauf, Schritt für Schritt. */
  trail: string
  /** Je verlorener Eingabe die Datei, der Text und was stattdessen in der Datei steht. */
  lost: string[]
  /** Text, den Minimap nach „Verwerfen“ von selbst oder in eine geschlossene Datei schrieb, oder über neueren eigenen. */
  outdated: string[]
  /** Fremder Text, den Minimap ohne „Überschreiben“ ersetzte. */
  overwritten: string[]
  /** Verworfener Text, der nach dem Schließen seines Tabs wieder ungespeichert in einem Feld stand. */
  returned: string[]
  /** Rückfragen nach einer Datei, die beim Erscheinen schon nicht mehr offen war. */
  overtaken: string[]
  /** Ein Weg endete nicht, obwohl jede Rückfrage beantwortet ist. */
  isStuck: boolean
  /** Wie oft ein Weg gelang. */
  left: number
}

/** Gleichverteilt in [0, 1), aus `seed` immer dieselbe Folge. */
function numbers(seed: number) {
  let state = seed * 7919
  return () => ((state = (state * 1103515245 + 12345) & 0x7fffffff) >> 8) / 0x7fffff
}
type Random = ReturnType<typeof numbers>

/** Wie lange ein Schreiben dauert, je bis zu welchem Wurf: sofort, bald, länger als das Warten; sonst sehr lange. */
const DELAYS: readonly (readonly [number, (random: Random) => number])[] = [
  [0.1, () => 0],
  [0.8, (random) => random() * 600],
  [0.95, (random) => 3000 + random() * 3000]
]
function writeDelay(random: Random): number {
  const dice = random()
  return Math.floor(DELAYS.find(([below]) => dice < below)?.[1](random) ?? 60_000)
}

/** Die Platte antwortet meist bald, manchmal erst nach dem Ende des Wartens, scheitert oder bleibt lange stumm. */
function slowDisk(api: FakeApi, random: Random, isDropped: (path: string, text: string) => boolean) {
  const disk = createDisk(Object.fromEntries(PATHS.map((path) => [path, path])), api)
  const overwritten: string[] = []
  const outdated: string[] = []
  const numberOf = (text: string) => Number(/^t(\d+)$/.exec(text)?.[1] ?? 0)
  const write = api.preview.save.getMockImplementation()!
  api.preview.save.mockImplementation(async (request): Promise<FileSaveResult> => {
    if (isDropped(request.path, request.text)) outdated.push(`${request.text} verworfen`)
    await new Promise((resolve) => setTimeout(resolve, writeDelay(random)))
    if (random() < 0.12) return { ok: false, reason: 'failed', message: 'Schreibschutz' }
    const before = disk.text(request.path)
    const result = await write(request)
    if (result.ok && numberOf(request.text) < numberOf(before)) outdated.push(`${request.text} über ${before}`)
    if (result.ok && !request.overwrite && before.startsWith('fremd') && request.expectedHash !== `#${before}`)
      overwritten.push(before)
    return result
  })
  return { ...disk, overwritten, outdated }
}

/** Hängt die Vorschau der montierten Tabs ein und aus wie Vue, das alte Feld mal vor, mal nach dem neuen. */
function mounting(api: FakeApi, random: Random) {
  const tabs = useViewTabsStore()
  const editing = useEditingStore()
  type Feed = ReturnType<typeof usePreviewFeed>
  const mounted = new Map<string, { path: string; pane: PaneId; feed: Feed; scope: EffectScope }>()
  const owners = new Map<PaneId, object>()
  const slots = {
    claim: (pane: PaneId, owner: object) => void owners.set(pane, owner),
    release: (pane: PaneId, owner: object) => owners.get(pane) === owner && owners.delete(pane)
  }
  let save: (() => void) | undefined
  const shownFiles = () =>
    tabs.mountedTabs.flatMap(({ layout, id }) =>
      panesOf(layout).flatMap(({ id: pane, content }) =>
        content?.kind === 'file' ? [{ key: `${id}/${pane}/${content.path}`, pane, path: content.path }] : []
      )
    )
  function mount({ key, pane, path }: ReturnType<typeof shownFiles>[number]) {
    const scope = effectScope()
    const feed = scope.run(() =>
      usePreviewFeed(
        {
          path,
          pane,
          name: path,
          isMarkdown: false,
          area: () => undefined,
          focused: () => undefined,
          canSave: () => true,
          held: () => tabs.paneOfFile(path) !== undefined
        },
        {
          edits: editing,
          slots,
          preview: api.preview,
          followSave: (run) => {
            save = run
            return () => void (save === run && (save = undefined))
          },
          clearFailure: () => undefined
        }
      )
    )!
    mounted.set(key, { path, pane, feed, scope })
    feed.start()
  }
  function unmount(key: string) {
    const one = mounted.get(key)!
    mounted.delete(key)
    one.feed.stop()
    one.scope.stop()
  }
  /** Gleicht die eingehängten Felder mit den Tabs ab. */
  function sync() {
    const wanted = shownFiles()
    const gone = [...mounted.keys()].filter((key) => !wanted.some((one) => one.key === key))
    const fresh = wanted.filter(({ key }) => !mounted.has(key))
    const isLate = random() < 0.3
    if (!isLate) gone.forEach(unmount)
    fresh.forEach(mount)
    if (isLate) gone.forEach(unmount)
  }
  return {
    sync,
    /** Das Feld des vorderen Tabs. */
    front: () => {
      const front = tabs.mountedTabs.find((tab) => tab.front)
      const pane = front && panesOf(front.layout)[0]?.id
      return [...mounted.values()].find((one) => one.pane === pane && front)
    },
    pressSave: () => save?.(),
    close: () => [...mounted.keys()].forEach(unmount)
  }
}

/** Ein Ablauf; braucht `vi.useFakeTimers()`. Jeder zweite Startwert beginnt mit der Automatik, jeder dritte beginnt im Workspace. */
export async function randomLeaving(seed: number): Promise<RandomResult> {
  setActivePinia(createPinia())
  const api = useFakeApi(createFakeApi())
  const random = numbers(seed)
  const pick = <T>(from: readonly T[]): T => from[Math.floor(random() * from.length)]!
  const editing = useEditingStore()
  const tabs = useViewTabsStore()
  const view = useViewStore()
  useSettingsStore().set('autoSave', seed % 2 === 0)
  editing.follow()
  const fields = mounting(api, random)
  const trail: string[] = []
  const last = new Map<string, string>()
  const dropped = new Set<string>()
  const disk = slowDisk(
    api,
    random,
    (path, text) => gone.has(text) || unwanted.has(text) || (dropped.has(text) && !tabs.paneOfFile(path))
  )
  /** Verworfene Texte, die der Nutzer seither nicht selbst speichern ließ. */
  const unwanted = new Set<string>()
  /** Verworfene Texte, deren Tab seither zu war. */
  const gone = new Set<string>()
  const returned = new Set<string>()
  const overtaken: string[] = []
  const running = new Set<Promise<unknown>>()
  let count = 0
  let left = 0
  let requestId = 0
  let isClosed = false

  const pass = async (ms: number) => {
    await vi.advanceTimersByTimeAsync(ms)
    fields.sync()
    await vi.advanceTimersByTimeAsync(0)
    for (const [path, text] of last) {
      if (dropped.has(text) && !tabs.paneOfFile(path)) gone.add(text)
      if (gone.has(text) && isHeld(path, text)) returned.add(`${path}: ${text}`)
    }
  }
  // Das Fenster kommt mit jeder Rückfrage nach vorn. Was im selben Augenblick noch schließt, soll zu sein.
  async function checkQuestion() {
    const { id, message, choices } = editing.asking!
    if (!choices.some((choice) => choice.id === 'discard')) return
    for (let tick = 0; tick < 50; tick++) await Promise.resolve()
    if (editing.asking?.id !== id) return
    const isDone = (path: string) => !editing.hasUnsaved([tabs.paneOfFile(path)].flatMap((pane) => pane ?? []))
    overtaken.push(...PATHS.filter((path) => message.includes(path) && isDone(path)))
  }
  api.app.focusWindow.mockImplementation(() => void checkQuestion())
  /** Steht der Text ungespeichert im offenen Feld, vorn oder in einem Tab dahinter? */
  function isHeld(path: string, text: string): boolean {
    const pane = tabs.paneOfFile(path)
    return !isClosed && !!pane && editing.hasUnsaved([pane]) && editing.matchesReviewSource(path, text)
  }

  async function open(path: Path) {
    if (seed % 3 === 0 && !tabs.paneOfFile(path)) {
      await tabs.showWorkspace()
      await useViewOpenStore().open({ kind: 'file', path })
    } else await tabs.openInNewTab({ content: { kind: 'file', path } })
    return `öffnet ${path}`
  }
  /** Öffnet eine Datei ohne Tab wieder. */
  function reopen() {
    const closed = PATHS.filter((path) => !tabs.paneOfFile(path))
    return open(pick(closed.length ? closed : PATHS))
  }
  function toggleAutoSave() {
    useSettingsStore().set('autoSave', !editing.autoSave)
    return `Automatik ${editing.autoSave ? 'an' : 'aus'}`
  }
  function type() {
    const front = fields.front()
    if (!front?.feed.session.model.editing.value) return 'wartet'
    const text = `t${String(++count)}`
    front.feed.session.input(text)
    last.set(front.path, text)
    return `${front.path}: ${text}`
  }
  function pressSave() {
    const front = fields.front()
    if (front) unwanted.delete(last.get(front.path) ?? '')
    fields.pressSave()
    return 'Cmd+S'
  }
  function follow(work: Promise<boolean>) {
    const ended = work.then((ok) => {
      if (ok) left++
      fields.sync()
    })
    running.add(ended)
    void ended.then(() => running.delete(ended))
  }
  /** Das Fenster geht erst eine Weile nach der Zustimmung; bis dahin lässt sie sich widerrufen. */
  function leaveWindow() {
    const id = ++requestId
    api.app.answerLeave.mockImplementation((answer) => {
      if (answer.requestId !== id) return
      if (!answer.allowed) return void (requestId = Math.max(requestId, id) + 1)
      setTimeout(() => {
        if (requestId === id) isClosed = true
      }, 200)
    })
    api.emit('app.leaveRequested', id)
  }
  function leave(): string {
    const front = tabs.frontTab
    const tab = pick(tabs.tabs.list)
    const way = Math.floor(random() * 5)
    if (way === 0) leaveWindow()
    else if (way === 1 && front) follow(tabs.closeOtherTabs(front.id))
    else if (way === 2 && fields.front()) follow(view.navigate({ type: 'close-pane', pane: fields.front()!.pane }))
    else if (way === 3) follow(view.switchWorkspace(undefined))
    else if (tab) follow(tabs.closeTab(tab.id))
    return ['Fenster zu', 'andere Tabs zu', 'Feld zu', 'Workspace weg', 'Tab zu'][way]!
  }
  function answer(id = pick(editing.asking!.choices).id): string {
    const { message, resolve } = editing.asking!
    for (const [path, text] of last) {
      if (!message.includes(path)) continue
      if (id === 'discard') {
        dropped.add(text)
        unwanted.add(text)
      } else if (id !== 'cancel') unwanted.delete(text)
    }
    resolve(id)
    return `Antwort ${id}`
  }
  function changeOutside() {
    const path = pick(PATHS)
    disk.change(path, `fremd${String(++count)}`)
    return `${path} fremd`
  }
  /** Was als Nächstes geschieht, je bis zu welchem Wurf; sonst wartet der Ablauf. */
  const STEP_WAYS: readonly (readonly [number, () => string | Promise<string>])[] = [
    [0.35, type],
    [0.45, pressSave],
    [0.66, () => open(pick(PATHS))],
    [0.72, reopen],
    [0.9, leave],
    [0.94, changeOutside],
    [0.97, toggleAutoSave]
  ]
  async function step(): Promise<string> {
    if (editing.asking && random() < 0.5) return answer()
    const choice = random()
    return (STEP_WAYS.find(([below]) => choice < below)?.[1] ?? (() => 'wartet'))()
  }

  for (const path of PATHS) {
    await open(path)
    await pass(0)
  }
  for (let at = 0; at < STEPS && !isClosed; at++) {
    trail.push(await step())
    await pass(random() < 0.5 ? 0 : Math.floor(random() * 1500))
  }
  // Jede Rückfrage bekommt eine Antwort: Danach muss jeder Weg enden, und die Platte ist still.
  for (let waited = 0; waited < 120 && !isClosed; waited++) {
    if (editing.asking) trail.push(answer('cancel'))
    await pass(1000)
  }
  // Wer zustimmte, ehe das Fenster ging, hat nichts mehr offen; was es noch schrieb, kommt an.
  const lost = [...last].flatMap(([path, text]) => {
    const now = disk.text(path)
    const isWritten = disk.written.some((one) => one.path === path && one.text === text)
    if (now === text || (isWritten && now.startsWith('fremd')) || dropped.has(text) || isHeld(path, text)) return []
    return [`${path}: ${text}, in der Datei ${now}`]
  })
  const isStuck = !isClosed && running.size > 0
  fields.close()
  await vi.advanceTimersByTimeAsync(120_000)
  vi.clearAllTimers()
  return {
    trail: trail.join(', '),
    lost,
    overwritten: disk.overwritten,
    outdated: disk.outdated,
    returned: [...returned],
    overtaken,
    isStuck,
    left: left + Number(isClosed)
  }
}
