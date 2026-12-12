// Typen für die Pakettests und tests/unit/scripts/devtools.test.ts.
import type { ChildProcess } from 'node:child_process'

type Target = { type: string; [key: string]: unknown }
type View = {
  id: unknown
  evaluate(expression: string, end?: number): Promise<unknown>
  close(end?: number): Promise<unknown>
}

export declare function until<T>(
  probe: (end: number) => T | Promise<T>,
  ok: (value: T) => boolean,
  timeout: number
): Promise<T | undefined>

export declare function devtools(app: Pick<ChildProcess, 'stderr' | 'exitCode' | 'signalCode'>): {
  targets(end?: number): Promise<Target[]>
  page(wanted: (target: Target) => boolean): Promise<View>
  connect(target: Target, end?: number): Promise<View>
}
