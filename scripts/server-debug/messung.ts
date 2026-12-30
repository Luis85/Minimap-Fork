/** Aus einzelnen Blicken auf den Server wird eine Messung, die sich mit einer früheren vergleichen lässt. Rein. */
import type { ServerState } from './prozess.ts'

/** Ein Schritt zwischen zwei Blicken; ohne `load` war der Server nicht da oder gerade neu gestartet. */
export interface Step {
  at: number
  /** Anteil der Zeit, in der der Hauptthread rechnete, in Prozent. */
  load?: number
  memoryMb?: number
  phones?: number
  agents?: number
  freeMb?: number
}
export interface Measurement {
  from: number
  to: number
  steps: number
  /** Schritte ohne laufenden Server. */
  away: number
  meanLoad: number
  highestLoad: number
  over40: number
  over80: number
  highestMemoryMb: number
  lowestFreeMb: number
  mostPhones: number
  mostAgents: number
  /** Stillstände ab einer Sekunde aus dem Protokoll. */
  stalls: number
  stallMs: number
  longestStallMs: number
}

/** Macht aus aufeinanderfolgenden Blicken Schritte. */
export function stepper(): (at: number, state: ServerState) => Step {
  let before: { at: number; pid: number; cpuMs: number } | undefined
  return (at, state) => {
    if ('reason' in state) {
      before = undefined
      return { at }
    }
    const { pid, cpuMs, ...rest } = state.value
    const last = before?.pid === pid && at > before.at ? before : undefined
    before = { at, pid, cpuMs }
    return { at, ...rest, ...(last && { load: Math.round(((cpuMs - last.cpuMs) / (at - last.at)) * 100) }) }
  }
}

const highest = (values: readonly number[]): number => values.reduce((most, value) => Math.max(most, value), 0)

export function measurementOf(
  steps: readonly Step[],
  stalls: readonly { ms: number }[],
  { from, to }: { from: number; to: number }
): Measurement {
  const valuesOf = (key: Exclude<keyof Step, 'at'>): number[] => steps.flatMap((step) => step[key] ?? [])
  const loads = valuesOf('load')
  const free = valuesOf('freeMb')
  const lengths = stalls.map(({ ms }) => ms)
  return {
    from,
    to,
    steps: loads.length,
    away: steps.filter(({ memoryMb }) => memoryMb === undefined).length,
    meanLoad: loads.length ? Math.round(loads.reduce((sum, load) => sum + load, 0) / loads.length) : 0,
    highestLoad: highest(loads),
    over40: loads.filter((load) => load > 40).length,
    over80: loads.filter((load) => load > 80).length,
    highestMemoryMb: highest(valuesOf('memoryMb')),
    lowestFreeMb: free.length ? Math.min(...free) : 0,
    mostPhones: highest(valuesOf('phones')),
    mostAgents: highest(valuesOf('agents')),
    stalls: lengths.length,
    stallMs: lengths.reduce((sum, ms) => sum + ms, 0),
    longestStallMs: highest(lengths)
  }
}

/** Eine gespeicherte Messung; `undefined`, wenn die Datei etwas anderes enthält. */
export function measurementIn(text: string): Measurement | undefined {
  try {
    const value = JSON.parse(text) as Partial<Measurement> | null
    const needed = ['from', 'to', 'steps', 'away', 'meanLoad', 'highestLoad', 'over40', 'over80'] as const
    const more = [
      'highestMemoryMb',
      'lowestFreeMb',
      'mostPhones',
      'mostAgents',
      'stalls',
      'stallMs',
      'longestStallMs'
    ] as const
    return [...needed, ...more].every((key) => typeof value?.[key] === 'number') ? (value as Measurement) : undefined
  } catch {
    return undefined
  }
}
