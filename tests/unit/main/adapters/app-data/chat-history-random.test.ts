/**
 * Zufällige Folgen aller Änderungen an Chats, mit Abbruch an jeder Stelle (remote-control/375, kritisch): Nach dem Laden
 * steht da, was zuletzt bestätigt gesichert war, oder die eine Sicherung danach, deren Bestätigung nicht mehr ankam.
 * Dazwischen zieht der alte Bestand um, Minimap startet neu, Lesen und Schreiben scheitern einzeln, und Abgelehntes wird
 * zurückgenommen: Danach steht auch davon nichts mehr da.
 */
import { expect, it } from 'vitest'
import { APP_FILES } from '@src/main/ports/app-data'
import type { NativeEntry } from '@src/main/ports/native-history'
import { chatHistory } from '@src/main/adapters/app-data/chat-history'
import { decodeNative } from '@src/main/adapters/app-data/native-history'
import { Gone, memoryDisk } from './chat-disk.testutil'
import { answer, chat } from './native-history.testutil'

type Turn = NativeEntry['conversation']['history'][number]

/** Ein Zufall, der sich mit seiner Zahl wiederholen lässt. */
function dice(seed: number) {
  let state = seed + 1
  return (sides: number): number => {
    state = (state * 48_271) % 2_147_483_647
    return state % sides
  }
}
/** Fertige Antworten fassen wir beim Schreiben zusammen: Gleich ist, was denselben Text, Anfang und Schluss hat. */
function events(turn: Turn): unknown[] {
  const all: unknown[] = []
  let text: { runId: string; from: number; to: number; text: string } | undefined
  for (const event of turn.events) {
    if (event.kind !== 'text-delta') {
      text = undefined
      all.push(event)
    } else if (text && text.runId === event.runId) {
      text.text += event.text
      text.to = event.sequence
    } else all.push((text = { runId: event.runId, from: event.sequence, to: event.sequence, text: event.text }))
  }
  return all
}
const shape = (entry: NativeEntry): string => {
  const { conversation, ...rest } = entry
  const history = conversation.history.map((turn) => ({ ...turn, events: events(turn) }))
  return JSON.stringify(sorted({ ...rest, conversation: { ...conversation, history } }))
}
const sorted = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(sorted)
  if (typeof value !== 'object' || value === null) return value
  const all = Object.entries(value).filter(([, one]) => one !== undefined)
  return Object.fromEntries(all.toSorted(([a], [b]) => (a < b ? -1 : 1)).map(([key, one]) => [key, sorted(one)]))
}

const CONFIG = { model: 'eins', effort: null, profile: 'workspace', cwd: '/repo' }
/** So kurz, dass in jeder Folge mehrmals ein ganzer Chat entsteht, während es weitergeht. */
const LONG_END = 1_500
let made = 0
function begin(entry: NativeEntry): void {
  const { conversation } = entry
  const { snapshot } = conversation
  const base = { ...snapshot, sequence: snapshot.sequence + 1 }
  const runId = `lauf-${(made += 1)}`
  const { sessionId } = snapshot
  conversation.snapshot = { ...base, phase: 'active', runId, config: CONFIG, pending: [] } as unknown as typeof snapshot
  const first = { sessionId, runId, kind: 'text-delta', text: 'los', sequence: base.sequence }
  conversation.history.push({ commandId: `neu-${made}`, prompt: `Frage ${made}`, events: [first] } as unknown as Turn)
}
function finish(entry: NativeEntry): void {
  const {
    runId: _run,
    config: _config,
    pending: _pending,
    ...rest
  } = entry.conversation.snapshot as Record<string, unknown>
  entry.conversation.snapshot = { ...rest, phase: 'free' } as unknown as typeof entry.conversation.snapshot
}
const isActive = (entry: NativeEntry): boolean => entry.conversation.snapshot.phase === 'active'

/** Alles, was sich an einem Chat ändert, auch an Ort und Stelle wie im Betrieb. */
const CHANGES: ((entry: NativeEntry, roll: (sides: number) => number) => void)[] = [
  (entry) => (isActive(entry) ? answer(entry, 'mehr Text ') : begin(entry)),
  (entry, roll) => answer(entry, 'x'.repeat(500 + roll(1_500))),
  (entry) => (isActive(entry) ? finish(entry) : begin(entry)),
  finish,
  (entry, roll) => (entry.title = `Titel ${roll(5)}`),
  (entry) => delete entry.title,
  (entry) => (entry.archived ? delete entry.archived : (entry.archived = true)),
  (entry) => (entry.allowsAll ? delete entry.allowsAll : (entry.allowsAll = true)),
  (entry, roll) => (entry.refusals ??= []).push({ commandId: `nein-${roll(99)}`, reason: 'busy' }),
  (entry) => entry.refusals?.shift(),
  (entry, roll) => (entry.draft = { revision: `r${roll(99)}`, text: 'Entwurf', quote: '', items: [], references: [] }),
  (entry) => delete entry.draft,
  (entry, roll) => ((entry.conversation.history.at(-1)!.observed ??= {})[String(roll(9))] = roll(1000)),
  (entry, roll) => delete entry.conversation.history[roll(entry.conversation.history.length)]!.observed,
  // Eine zurückgenommene Nachricht, meist die letzte, manchmal eine davor.
  (entry, roll) => {
    const { history } = entry.conversation
    if (history.length > 2) history.splice(history.length - 1 - roll(2), 1)
  },
  (entry, roll) => (entry.lastActivity = roll(10_000))
]

/** Ändert einen Chat ein- bis dreimal und nennt, wie er danach aussieht. */
function change(entry: NativeEntry, roll: (sides: number) => number): string {
  for (let count = roll(3); count >= 0; count -= 1) CHANGES[roll(CHANGES.length)]!(entry, roll)
  const valid = decodeNative({ format: 1, entries: [structuredClone(entry)] })
  if ('reason' in valid) throw Error(`ungültige Testdaten: ${JSON.stringify(entry).slice(0, 900)}`)
  return shape(entry)
}
/** Lässt den ganzen Chat zwischendurch ein Stück weit kommen. */
async function pause(ticks: number): Promise<void> {
  for (let count = ticks; count > 0; count -= 1) await new Promise((resolve) => setImmediate(resolve))
}

type Disk = ReturnType<typeof memoryDisk>
type Allowed = (string | undefined)[][]
const idIn = (entry: NativeEntry) => entry.conversation.snapshot.sessionId

/** Der gemeinsame Bestand vor dem Umzug, mit dem ersten Chat darin. */
function oldStore(first: NativeEntry) {
  let entries = [structuredClone(first)]
  let changes = 1
  const stamp = () => ({ value: `alt-${changes}` })
  return {
    data: {
      read: (file: string) => ({
        ok: true as const,
        value: file === APP_FILES.nativeSessions ? { format: 1, entries: structuredClone(entries) } : undefined
      })
    },
    files: {
      stamp,
      drop: async (ids: readonly string[]) => {
        entries = entries.filter((entry) => !ids.includes(idIn(entry)))
        changes += 1
        return stamp()
      }
    }
  }
}

/** Bringt die Felder von `target` auf den Stand von `source`; das Objekt bleibt dasselbe. */
function takeFields(target: object, source: object): void {
  for (const key of Object.keys(target)) if (!(key in source)) Reflect.deleteProperty(target, key)
  Object.assign(target, source)
}
/** Nimmt eine Änderung zurück wie der Kern: Der Chat, seine Runden und ihre Ereignisse bleiben dieselben Objekte. */
function takeBack(entry: NativeEntry, before: NativeEntry): void {
  const { conversation } = entry
  const { history } = conversation
  const known = new Map(history.map((turn) => [turn.commandId, turn]))
  const turns = before.conversation.history.map((turn) => {
    const own = known.get(turn.commandId)
    if (!own) return turn
    // Ereignisse kommen nur hinten dazu.
    own.events.length = turn.events.length
    takeFields(own, { ...turn, events: own.events })
    return own
  })
  history.splice(0, history.length, ...turns)
  takeFields(entry, { ...before, conversation })
  takeFields(conversation, { ...before.conversation, history })
}

/** Startet Minimap auf dieser Platte. Scheitert ein Schritt beim Laden, folgt der nächste Start. */
function started(disk: Disk, old: ReturnType<typeof oldStore>, now: () => number) {
  for (let count = 0; count < 50; count += 1) {
    const history = chatHistory(old.data, disk.port, undefined, { now, longEnd: LONG_END })
    const read = history.load()
    history.clearRest(async () => [])
    if ('value' in read && !history.notices().length) return { history, entries: read.value }
  }
  throw Error('startet nie')
}

/** Spielt eine Folge bis zum Abbruch; nennt je Chat, was danach dastehen darf. */
async function play(seed: number, dieAt: number, flaky: 'nie' | 'vorher' | 'nachher') {
  const roll = dice(seed)
  const entries = [chat(0, 5), chat(1, 2)]
  const ids = entries.map(idIn)
  const old = oldStore(entries[0]!)
  /** `undefined`: Den Chat gibt es nicht. Der erste kommt aus dem alten Bestand und darf nie fehlen. */
  const allowed: Allowed = [[shape(entries[0]!)], [undefined]]
  let steps = 0
  let time = 0
  const now = () => (time += 5_000)
  /** Dieselbe Platte unter einem neuen Minimap: Vom vorigen kommt nichts mehr an. */
  function plugged(files?: Map<string, string>): Disk {
    const next = memoryDisk(files, old.files)
    next.dieAt(dieAt - steps)
    if (flaky === 'nie') return next
    next.failWhen(() => roll(6) === 0 && (flaky === 'vorher' || 'nachher'))
    return next
  }
  let disk = plugged()
  let history: ReturnType<typeof chatHistory> | undefined

  function restart(): void {
    const files = new Map(disk.files)
    if (history) {
      steps += disk.steps()
      disk.dieAt(0)
      disk = plugged(files)
    }
    const next = started(disk, old, now)
    history = next.history
    if (flaky !== 'nie') disk.failReadWhen(() => roll(8) === 0)
    for (const [index, id] of ids.entries()) {
      const entry = next.entries.find((one) => idIn(one) === id)
      if (entry) entries[index] = entry
      const shown = entry && shape(entry)
      expect(allowed[index], `Folge ${seed}, Neustart`).toContain(shown)
      allowed[index] = [shown]
    }
  }
  /** Sichert; abgelehnt, nimmt der Aufrufer es manchmal zurück und sichert noch einmal, wie der Kern. */
  function save(index: number, entry: NativeEntry, before: NativeEntry): void {
    const next = shape(entry)
    if ('value' in history!.save(entry)) {
      allowed[index] = [next]
      return
    }
    if (roll(2) === 0 || !allowed[index]!.includes(shape(before))) return
    // An Ort und Stelle, wie der Kern: Ein neues Objekt schriebe immer eine neue Zeile.
    takeBack(entry, before)
    if ('value' in history!.save(entry)) allowed[index] = [shape(entry)]
  }
  function turn(): void {
    const index = roll(2)
    const entry = entries[index]!
    if (roll(25) === 0) {
      allowed[index]!.push(undefined)
      if ('value' in history!.remove([ids[index]!])) allowed[index] = [undefined]
      return
    }
    const before = structuredClone(entry)
    allowed[index]!.push(change(entry, roll))
    // Manche Sicherung wartet noch; der ganze Chat kann ihr zuvorkommen.
    if (roll(4) > 0) save(index, entry, before)
  }

  try {
    restart()
    for (let count = 0; count < 60; count += 1) {
      if (roll(20) === 0) restart()
      else turn()
      await pause(roll(4))
    }
  } catch (error) {
    if (!(error instanceof Gone)) throw error
  }
  return { files: new Map(disk.files), steps: steps + disk.steps(), allowed, ids, old }
}

function check({ files, allowed, ids, old }: Awaited<ReturnType<typeof play>>, where: string): NativeEntry[] {
  const disk = memoryDisk(files, old.files)
  const history = chatHistory(old.data, disk.port, undefined, { longEnd: LONG_END })
  const read = history.load()
  if ('reason' in read) throw Error(`${where}: ${read.reason}`)
  expect(history.notices(), where).toEqual([])
  for (const [index, id] of ids.entries()) {
    const entry = read.value.find((one) => idIn(one) === id)
    const now = entry && shape(entry)
    if (!allowed[index]!.includes(now)) expect(now, where).toEqual(allowed[index]!.at(-1))
    if (!entry) continue
    // Und es geht dort weiter: sichern, noch einmal laden.
    entry.title = 'danach'
    expect(history.save(entry), where).toEqual({ value: true })
  }
  const again = chatHistory(old.data, memoryDisk(new Map(disk.files), old.files).port).load()
  expect('value' in again && again.value.map(shape), where).toEqual(read.value.map(shape))
  return read.value
}

/** Bewusst viele Folgen; neben anderen Läufen dauert das länger als sonst ein Test. */
const MANY_MS = 60_000

it.each(Array.from({ length: 12 }, (_, seed) => seed))(
  'Folge %i: an jeder Stelle abgebrochen, geht nichts verloren',
  async (seed) => {
    const { steps } = await play(seed, Infinity, 'nie')
    expect(steps).toBeGreaterThan(20)
    for (let at = 1; at <= steps + 1; at += 1) check(await play(seed, at, 'nie'), `Folge ${seed}, Schritt ${at}`)
  },
  MANY_MS
)

it.each(['vorher', 'nachher'] as const)(
  'hält auch, wenn zwischendurch einzelne Schritte scheitern: %s, als sie wirkten',
  async (way) => {
    for (let seed = 100; seed < 140; seed += 1) {
      const { steps } = await play(seed, Infinity, way)
      for (const at of [Infinity, Math.floor(steps / 3), Math.floor(steps / 2), steps - 1])
        check(await play(seed, at, way), `Folge ${seed}, Schritt ${at}`)
    }
  },
  MANY_MS
)
