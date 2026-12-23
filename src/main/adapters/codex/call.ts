/**
 * Die Aufrufe von Codex aus dem Katalog (cli-aufrufe/04, ADR 0045): App Server, Proben, Terminal und Kontingent
 * setzen Argumente und Umgebung nur noch über `composeCall` zusammen. Zusatzargumente prüft die Hilfe des
 * Unterbefehls (Q9, Q14) aus der Programmsuche (cli-aufrufe/49). Gefragt wird nur, wenn ein Weg Zusatzargumente hat;
 * ohne lesbare Hilfe gilt „nicht prüfbar“, kein `flag-unknown`. `-c`-Schlüssel prüft keine Hilfe.
 */
import { composeCall } from '../../../shared/cli-calls/compose'
import { composeProbe } from '../../../shared/cli-calls/probe'
import { overridesNeedTemplate, withGitTemplate, type ReadBranches } from '../../../shared/cli-calls/template'
import type { CallPlan, CallRequest, CliCallReason, PathOverrides } from '../../../shared/cli-calls/types'
import type { Refused } from '../../../shared/file-problem'
import type { CallPrograms } from '../../ports/agent-cli'

type CodexPath = 'codex.chat' | 'codex.probe' | 'codex.terminal' | 'codex.quota'
type Composed = CallPlan | Refused<CliCallReason>

/** Das System des Starts, wie es `systems` im Katalog nennt. */
export const codexSystem = (platform: string) => platform + '-' + process.arch

/** Der Aufruf einer Probe mit den gespeicherten Abweichungen von `codex.probe` (Vorschau = Start); ohne Eingabe. */
export const codexProbe = (
  values: CallRequest['values'],
  env?: Record<string, string>,
  overrides: PathOverrides = {}
): Composed => composeProbe('codex', values, overrides, env)

/** Wo ein Aufruf startet, für Vorlagenvariablen in seinen Zusätzen (cli-aufrufe/35, Q26). */
interface CodexPlace {
  cwd?: string | undefined
  branches?: ReadBranches | undefined
  /** Die Hilfe der Programmsuche; ohne sie ist kein Zusatzargument prüfbar. */
  help?: CallPrograms['help'] | undefined
}

/**
 * Setzt den Aufruf eines Wegs zusammen. Ohne Zusatzargumente und Variablen sofort, damit ein Start so synchron bleibt
 * wie bisher; mit Zusatzargumenten erst nach der Hilfe des installierten Programms, mit Variablen nach ihrem Kontext.
 */
export function codexCall(
  path: CodexPath,
  given: CallRequest,
  platform: string,
  place: CodexPlace = {}
): Composed | Promise<Composed> {
  const compose = ({ overrides = {}, ...perCall }: CallRequest, help?: string) =>
    composeCall(path, overrides, { ...perCall, system: codexSystem(platform), ...(help !== undefined && { help }) })
  const extra = !!given.overrides?.extra?.length
  if (!extra && !overridesNeedTemplate(given.overrides ?? {})) return compose(given)
  return Promise.all([
    withGitTemplate(path, given, place.cwd, place.branches),
    extra ? place.help?.(path) : undefined
  ]).then(([request, help]) => compose(request, help))
}
