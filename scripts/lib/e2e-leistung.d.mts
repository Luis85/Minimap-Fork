export interface Way {
  name: string
  run: () => Promise<void>
  back?: () => Promise<void>
}
export interface WayTimes {
  name: string
  count: number
  medianMs: number
  p90Ms: number
  longestMs: number
}
interface Recording {
  operations: (WayTimes & { totalMs: number; onThreadMs: number; errors: number })[]
  threadCpuMs: number
  unnamedMs: number
  elapsedMs: number
  stalls: { count: number; totalMs: number; longest: { ms: number; during: string[] }[] }
}
export interface Phase {
  name: string
  ways: WayTimes[]
  recording?: Recording | undefined
}
interface Report {
  version: number
  commit: string
  machine: { platform: string; cores: number; memoryGb: number }
  project: Record<string, number>
  phases: readonly Phase[]
}
export declare function wayTimes(name: string, times: readonly number[]): WayTimes
export declare function measureWays(ways: readonly Way[], rounds: number, now?: () => number): Promise<WayTimes[]>
export declare function missingParts(phases: readonly Phase[]): string[]
export declare function performanceReport(
  measured: { commit: string; project: Record<string, number>; phases: readonly Phase[] },
  machine: { platform: string; cores: number; memoryBytes: number }
): Report
export declare function reportText(report: Report): string
