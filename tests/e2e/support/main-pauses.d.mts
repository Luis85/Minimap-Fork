import type { Profiler } from 'node:inspector'

interface MeasuredPauses {
  mainMaxDelayMs: number
  mainP99Ms: number
  /** Beginn, Ende und Rechenzeit des Hauptthreads in µs; die Uhr ist `process.hrtime`. */
  longest: { from: number; to: number; cpu: number }
  profile: Pick<Profiler.Profile, 'nodes' | 'samples' | 'timeDeltas' | 'startTime'>
}

export interface LongestPause {
  wallMs: number
  cpuMs: number
  /** Je Funktion Name, Ort und Zeit, die längsten zuerst. */
  ran: string[]
  text: string
}

export function startPauses(): Promise<void>
export function stopPauses(): Promise<MeasuredPauses>
export function describePause(measured: Pick<MeasuredPauses, 'longest' | 'profile'>): LongestPause
