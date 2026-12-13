/** Lokale Prüfschritte am freigegebenen Browser-Tab und ihre Belege. */
import type { ViewportSize } from '../browser'

interface CheckIdentity {
  sessionId?: string | undefined
  task?: string | undefined
}
interface Inputs {
  check_snapshot: CheckIdentity
  check_capture: CheckIdentity
  check_expect: CheckIdentity &
    ({ kind: 'visible'; name: string; role?: string | undefined } | { kind: 'route'; route: string })
  check_open: CheckIdentity & { route: string }
  check_click: CheckIdentity & { ref: string }
}
export type CheckTool = keyof Inputs
export type CheckInput<T extends CheckTool> = Inputs[T]

/** So viele Elemente nennt ein Ausschnitt höchstens; so lang ist ein Name darin. */
export const MAX_SNAPSHOT_ELEMENTS = 200
export const MAX_SNAPSHOT_NAME = 120

/** Eine kurzlebige Referenz aus dem Ausschnitt: Dokumentgeneration und Knoten, `<epoch>:<node>`. */
const CHECK_REF = /^(\d{1,9}):(\d{1,12})$/
export const checkRef = (documentEpoch: number, node: number): string => `${documentEpoch}:${node}`
export function readCheckRef(ref: string): { documentEpoch: number; node: number } | undefined {
  const match = CHECK_REF.exec(ref)
  return match ? { documentEpoch: Number(match[1]), node: Number(match[2]) } : undefined
}

/** Was die App im Prüftab selbst geprüft hat (N4): sichtbar, Route oder eine Aufnahme. */
export type CheckFinding =
  | { kind: 'visible'; role: string; name: string }
  | { kind: 'route'; route: string }
  | { kind: 'capture'; capture: string }

/** Ein App-geprüfter Beleg: was, ob erfüllt, Herkunft, Zeit (ISO) und Viewport. */
export interface CheckEvidence {
  finding: CheckFinding
  passed: boolean
  origin: string
  at: string
  viewport: ViewportSize
}
