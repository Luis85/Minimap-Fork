/**
 * Warum die Läufe etwas ablehnen, in den Worten des Katalogs und des Fensters (workflow-board/88): Der Katalog schreibt
 * Gründe mit Bindestrich, das Fenster behält `RunReason`. Rein.
 */
import { runReason, type RunReason } from '../contract/workflow-runs'

const wordOf = (reason: RunReason): string => reason.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())

/** Der Grund in den Worten dieser Operation; nennt sie ihn nicht, ist es `unavailable`. */
export function runRefusal<Reason extends string>(
  { reasons }: { readonly reasons: Readonly<Record<Reason, unknown>> },
  reason: RunReason
): Reason | 'unavailable' {
  return (Object.keys(reasons) as Reason[]).find((one) => one === wordOf(reason)) ?? 'unavailable'
}

/** Der Grund einer Operation in den Worten des Fensters. */
export const runReasonOf = (word: string): RunReason =>
  runReason.options.find((reason) => wordOf(reason) === word) ?? 'unavailable'
