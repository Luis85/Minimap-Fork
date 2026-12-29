/**
 * Womit der Hauptthread rechnet, während eine Aufzeichnung läuft (remote-control/350): V8 sieht alle zehn Millisekunden
 * nach, welche Funktion gerade dran ist. Benannte Vorgänge zählen nur bis zu ihrem ersten Warten; das meiste rechnet Minimap
 * danach, und das stand bisher ohne Namen da.
 *
 * Heraus kommen Namen von Funktionen mit Datei und Zeile des gebauten Programms, nie Ordner, Werte oder Texte.
 */
import { Session, type Profiler } from 'node:inspector'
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

const spotOf = ({ functionName, url, lineNumber }: Profiler.ProfileNode['callFrame']): string => {
  const file = url.split(/[\\/]/).at(-1)
  return `${functionName || '(anonym)'}${file ? ` ${file}:${lineNumber + 1}` : ''}`
}

/** Je Funktion ihre eigene Zeit und die samt allem, was sie aufrief; `ownMs` ordnet eingebaute mit ein. */
export function spotsIn({ nodes, samples = [], timeDeltas = [] }: Profiler.Profile): HotSpots {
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
  for (const [id, ms] of own) {
    const node = byId.get(id)
    if (!node || FRAME.includes(node.callFrame.functionName)) continue
    add(spotOf(node.callFrame), 'ownMs', ms)
    // Ruft sich eine Funktion selbst auf, zählt ihre Zeit trotzdem nur einmal.
    const above = new Set<string>()
    for (let at: number | undefined = id; at !== undefined; at = parents.get(at)) {
      const { callFrame } = byId.get(at)!
      if (!FRAME.includes(callFrame.functionName)) above.add(spotOf(callFrame))
    }
    for (const name of above) add(name, 'totalMs', ms)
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
