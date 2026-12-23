/**
 * Die Probe eines Anbieters (`claude.probe`, `codex.probe`, `antigravity.probe`), wie die Vorschau sie zeigt
 * (cli-aufrufe/46): mit den gespeicherten Abweichungen ihres Wegs und dem Kontext der Vorlagenvariablen. Jede Stelle,
 * die eine Probe startet, setzt sie hier zusammen.
 */
import type { Refused } from '../file-problem'
import { composeCall } from './compose'
import { PROBE_PATHS, type ProgramProvider } from './overrides'
import { withCallTemplate } from './template'
import type { CallPlan, CallValues, CliCallReason, PathOverrides } from './types'

export function composeProbe(
  provider: ProgramProvider,
  values: CallValues,
  overrides: PathOverrides = {},
  /** Die Protokollvariablen des Aufrufs, etwa das Profil der Proben von Codex. */
  env?: Readonly<Record<string, string>>
): CallPlan | Refused<CliCallReason> {
  const request = withCallTemplate({ values, overrides, ...(env && { env }) }, undefined)
  return composeCall(PROBE_PATHS[provider], overrides, request)
}
