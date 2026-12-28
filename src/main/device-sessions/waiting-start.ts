/** Übergibt eine wartende Nachricht vom Handy (`waiting-messages.ts`) an ihren Chat und sagt, was aus ihr wurde. */
import type { PromptTextOf } from '../../shared/prompts/text-of'
import { attachmentsOf, type RemoteAttached } from '../../shared/remote/images'
import { followsAlone } from '../../shared/sessions/native-provider'
import type { NativeReason } from '../../shared/sessions/native-reason'
import type { WokenBy } from '../../shared/sessions/woken-by'
import { startNative, type NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import type { Mentions } from './mentions'
import { optionsFor } from './run-options'
import type { NativeItem } from './sources'
import type { StartWaiting, WaitingOutcome } from './waiting-messages'

interface Order {
  sessions: NativeSessions
  prompt: string
  attached: RemoteAttached | undefined
  mentions?: Pick<Mentions, 'resolve'> | undefined
  /** Das Projekt ist offen, der Chat derselbe und das Gerät noch gekoppelt. */
  current: () => boolean
  held: () => Promise<boolean>
  authorized: () => boolean
  /** Ob das Gerät einen beendeten Chat fortsetzen darf. */
  mayStart: () => boolean
  gate: ContextGate | undefined
  promptText: PromptTextOf
  /** Warum Minimap den Chat weckt; fehlt bei der Nachricht eines Menschen. */
  woken?: WokenBy[] | undefined
  /** Der Datenordner und jeder andere gesperrte Ort bleiben zu, auch wenn sich ein Verweis inzwischen ändert (E267). */
  pathsAllowed?: (() => Promise<boolean>) | undefined
}

/** Bei `busy`, `session-busy` und `wrong-run` ging nichts hinaus: Der Chat schließt den Lauf noch ab, oder ein anderer begann. */
function outcomeOf(reason: NativeReason): WaitingOutcome {
  if (reason === 'busy' || reason === 'wrong-run' || reason === 'session-busy') return 'early'
  if (reason === 'folder-busy') return 'occupied'
  if (reason === 'unclear') return 'unclear'
  return reason === 'unsupported' || reason === 'invalid' ? 'unsuited' : 'declined'
}

/** Nach einem Fehler darf auch ein Chat weitergehen, den dieser Fehler beendete; sonst nur, wenn es jemand wählt. */
const mayReopen = ({ lastRun }: NativeItem['snapshot'], after: string | undefined): boolean =>
  after === undefined || lastRun?.result.kind === 'failed'

export function startWaiting(item: NativeItem, order: Order): StartWaiting {
  const { sessions, prompt, attached, current, held, authorized, mayStart, gate, promptText, woken } = order
  const { pathsAllowed = async () => true } = order
  const mentioned = async () =>
    (await order.mentions?.resolve(item.entry.environment, attached?.mentions)) ?? { value: { items: [] } }
  return async (commandId, after) => {
    if (!authorized()) return 'revoked'
    if (!current() || (await held()) || !(await pathsAllowed())) return 'refused'
    const options = await optionsFor(item, sessions)
    if (!options) return 'refused'
    // Seit dem Absenden kann ein Eintrag verschwunden sein: Ohne ihn geht sie nicht ab.
    const found = await mentioned()
    if ('reason' in found) return found
    if (!authorized()) return 'revoked'
    if (!current()) return 'refused'
    if (item.snapshot.phase === 'ended') {
      if (!mayReopen(item.snapshot, after) || !mayStart()) return 'refused'
      if ('reason' in (await item.resume())) return 'refused'
    }
    const { sessionId, sequence, phase, lastRun } = item.snapshot
    const goes = () => authorized() && current()
    // Von selbst geht sie nur auf genau diesen Lauf und nur, wo jede Aktion einzeln fragt oder gar nichts schreibt.
    if (after !== undefined && (phase === 'active' || lastRun?.runId !== after)) return 'early'
    if (after !== undefined && !followsAlone(options.profile)) return 'unsuited'
    const started = await startNative(
      item,
      {
        sessionId,
        commandId,
        expectedSequence: sequence,
        options,
        prompt,
        ...attachmentsOf(attached ?? {}, found.value.items),
        // An einen Abschluss bindet sie auch der Verlauf selbst; nach einem anderen Ende genügt `expectedSequence`.
        ...(after !== undefined && lastRun?.result.kind === 'completed' && { after: { runId: after, sequence } })
      },
      {
        ...{ gate, promptText, woken },
        ...{ current: goes, permission: goes, checkReferences: pathsAllowed, profileSource: 'device' as const }
      }
    )
    return 'reason' in started ? outcomeOf(started.reason) : 'sent'
  }
}
