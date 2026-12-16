/**
 * Was der Systemmonitor zeigt (systemmonitor/01, Spec Q24, Q27): je Prozess
 * von Electron CPU, Speicher und Art, oben eine Summe. Nur zum Ansehen; keine
 * Schwelle, keine Bewertung. Die Terminals (systemmonitor/02) und die Zeile
 * „Claude Code“ (systemmonitor/03) kommen als weitere Felder an
 * `MonitorSnapshot` dazu, nicht als neue Art hier.
 */

/**
 * Die Arten der Prozesse von Electron, in der Folge der Tabelle. `helper`: ein
 * Hilfsprozess der App (`utilityProcess`, etwa der PTY-Helfer unter Windows);
 * `worker`: ein Dienst von Chromium (Netz, Speicher, Audio, Sandbox).
 */
export const APP_PROCESS_KINDS = ['main', 'window', 'gpu', 'helper', 'worker'] as const
export type AppProcessKind = (typeof APP_PROCESS_KINDS)[number]

/** Ein Prozess von Electron mit seinen Werten zum Zeitpunkt der Messung. */
export interface AppProcess {
  pid: number
  kind: AppProcessKind
  /** CPU seit der letzten Messung, in Prozent eines Kerns (über 100 bei mehreren Kernen). */
  cpuPercent: number
  /** Belegter Arbeitsspeicher in Byte. */
  memoryBytes: number
  /** Was der Prozess ist, soweit bekannt: der Titel des Fensters oder der Name des Dienstes. */
  label?: string
}

/** Ein Stand des Monitors, alle 2 s neu, solange eine Seite ihn zeigt. */
export interface MonitorSnapshot {
  app: AppProcess[]
}

export interface MonitorTotal {
  cpuPercent: number
  memoryBytes: number
}

/** Die Summe oben auf der Seite. */
export function monitorTotal(processes: readonly Pick<AppProcess, 'cpuPercent' | 'memoryBytes'>[]): MonitorTotal {
  return processes.reduce(
    (total, { cpuPercent, memoryBytes }) => ({
      cpuPercent: total.cpuPercent + cpuPercent,
      memoryBytes: total.memoryBytes + memoryBytes
    }),
    { cpuPercent: 0, memoryBytes: 0 }
  )
}

/**
 * Die Folge der Zeilen: nach Art, dann nach PID. Nie nach Last, damit keine
 * Zeile alle 2 s springt (ruhig statt aufdringlich).
 */
export function appProcessOrder<P extends Pick<AppProcess, 'pid' | 'kind'>>(processes: readonly P[]): P[] {
  const rank = (kind: AppProcessKind): number => APP_PROCESS_KINDS.indexOf(kind)
  return [...processes].sort((a, b) => rank(a.kind) - rank(b.kind) || a.pid - b.pid)
}
