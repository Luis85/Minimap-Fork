/**
 * Womit der Hauptthread rechnet, während eine Aufzeichnung läuft (remote-control/350): V8 sieht alle zehn Millisekunden
 * nach, welche Funktion gerade dran ist. Benannte Vorgänge zählen nur bis zu ihrem ersten Warten; das meiste rechnet Minimap
 * danach, und das stand bisher ohne Namen da.
 *
 * Heraus kommen Namen von Funktionen mit Datei und Zeile des gebauten Programms, nie Ordner, Werte oder Texte. V8 nennt
 * auch anderes „Name“: bei einem regulären Ausdruck seinen Quelltext, bei einer Methode mit berechnetem Namen dessen Wert.
 * Darin kann ein Pfad stehen. Darum gilt nur, was wie ein Name im Programm aussieht. Code aus Text nennt mit `sourceURL`
 * einen Ort nach Belieben; eine Datei steht darum nur da, wenn sie unter dem Ordner des Programms liegt.
 */
import { Session, type Profiler } from 'node:inspector'
import { sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { PerformanceRecording } from '../../shared/agent-api/operations/record-performance'

type HotSpots = NonNullable<PerformanceRecording['hotSpots']>
export interface Sampler {
  start(): void
  /** Beendet die Stichproben; leer, wenn es keine gab. */
  stop(): HotSpots
}

const EVERY_US = 10_000
const MOST_SPOTS = 30
/** Ruhe und der Rahmen darum sind keine Arbeit. */
const FRAME: readonly string[] = ['(root)', '(idle)', '(program)']

const isSampling = ({ url }: Profiler.ProfileNode['callFrame']): boolean => url === 'node:inspector'
/** `lesen`, `Bestand.lesen`, `get #stand`, `async lesen`. */
const NAME = /^(?:(?:get|set|async|static|bound|new) )*[\w$#]{1,80}(?:\.[\w$#]{1,80}){0,4}$/
/** Was V8 selbst so nennt, etwa `(garbage collector)`. */
const BUILT_IN = /^\([a-z ]{1,40}\)$/
/** Der Name der Datei am Ende eines Orts im Programm. */
const FILE = /[\w.@-]{1,80}\.[cm]?[jt]s$/
const OF_NODE = /^node:[\w/]{1,80}$/
/** Der Ordner des Programms samt seinen Paketen: Das gebaute liegt in `out…/main`, im Test in `src/main`. */
const HOME = import.meta.dirname.replace(/[\\/](?:out[^\\/]*|src)[\\/]main(?:[\\/].*)?$/, '')

function nameOf(name: string): string {
  if (!name) return '(anonym)'
  if (name.startsWith('RegExp:')) return '(RegExp)'
  return NAME.test(name) || BUILT_IN.test(name) ? name : '(anderer Name)'
}
function fileOf(url: string, home: string): string | undefined {
  if (OF_NODE.test(url)) return url
  const inside = url.startsWith(home + sep) || url.startsWith(`${pathToFileURL(home).href}/`)
  return inside ? FILE.exec(url)?.[0] : undefined
}
function spotOf({ functionName, url, lineNumber }: Profiler.ProfileNode['callFrame'], home: string): string {
  const file = fileOf(url, home)
  return `${nameOf(functionName)}${file ? ` ${file}:${lineNumber + 1}` : ''}`
}

/** Je Funktion ihre eigene Zeit und die samt allem, was sie aufrief; `ownMs` ordnet eingebaute mit ein. */
export function spotsIn({ nodes, samples = [], timeDeltas = [] }: Profiler.Profile, home = HOME): HotSpots {
  const own = new Map<number, number>()
  samples.forEach((id, at) => own.set(id, (own.get(id) ?? 0) + Math.max(0, timeDeltas[at] ?? 0) / 1_000))
  const parents = new Map(nodes.flatMap(({ id, children = [] }) => children.map((child) => [child, id] as const)))
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const spots = new Map<string, { ownMs: number; totalMs: number }>()
  const add = (name: string, key: 'ownMs' | 'totalMs', ms: number) => {
    const spot = spots.get(name) ?? { ownMs: 0, totalMs: 0 }
    spot[key] += ms
    spots.set(name, spot)
  }
  /** Die Funktion und alle darüber, von innen nach außen. */
  const stackOf = (id: number) => {
    const stack = []
    for (let at: number | undefined = id; at !== undefined; at = parents.get(at)) stack.push(byId.get(at)!.callFrame)
    return stack.filter(({ functionName }) => !FRAME.includes(functionName))
  }
  for (const [id, ms] of own) {
    const stack = stackOf(id)
    // Die Stichproben ein- und auszuschalten kostet selbst Zeit.
    if (!stack[0] || FRAME.includes(byId.get(id)!.callFrame.functionName) || stack.some(isSampling)) continue
    add(spotOf(stack[0], home), 'ownMs', ms)
    // Ruft sich eine Funktion selbst auf, zählt ihre Zeit trotzdem nur einmal.
    for (const name of new Set(stack.map((frame) => spotOf(frame, home)))) add(name, 'totalMs', ms)
  }
  const rows = [...spots].map(([name, { ownMs, totalMs }]) => ({
    ...{ name, ownMs: Math.round(ownMs), totalMs: Math.round(totalMs) }
  }))
  const most = (key: 'ownMs' | 'totalMs') => rows.toSorted((a, b) => b[key] - a[key]).slice(0, MOST_SPOTS)
  return [...new Set([...most('totalMs'), ...most('ownMs')])]
}

export function v8Sampler(): Sampler {
  let session: Session | undefined
  return {
    start() {
      const next = new Session()
      next.connect()
      next.post('Profiler.enable')
      next.post('Profiler.setSamplingInterval', { interval: EVERY_US })
      next.post('Profiler.start')
      session = next
    },
    stop() {
      let spots: HotSpots = []
      // Am eigenen Prozess antwortet V8 noch während des Aufrufs.
      session?.post('Profiler.stop', (error, result) => {
        if (!error) spots = spotsIn(result.profile)
      })
      session?.disconnect()
      session = undefined
      return spots
    }
  }
}
