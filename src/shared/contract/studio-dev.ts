/**
 * Vertrag für den Dev-Browser aus der Session (agent-driven-interactions/61): Der Hauptprozess bittet das Fenster
 * der Umgebung, den registrierten Prototyp einer Bindung zu zeigen (`show`), das Fenster meldet, ob es ging
 * (`shown`). Ein offener Entwurf im Studio verdrängt nichts: Dann zeigt das Fenster nichts und meldet `draft-open`.
 * `target` ist der Einstieg des Nutzers aus Terminal und Interaktionsrahmen: dasselbe Ziel aus dem Register.
 */
import * as v from 'valibot'
import { isStudioId } from '../studio/ids'
import { prototypeSourceSchema } from '../studio/source'
import { event, nothing, request } from './define'
import { sessionId } from './values'

const view = v.pipe(v.string(), v.regex(/^dv-\d{1,9}$/))
const prototypeId = v.pipe(
  v.string(),
  v.check((value) => isStudioId('pr', value))
)

/** Was das Fenster auf `show` meldet. */
export const DEV_SHOWN = ['shown', 'draft-open', 'failed'] as const

/** Warum der Einstieg des Nutzers kein Ziel hat. */
export const DEV_TARGET_REASONS = ['no-prototype', 'ambiguous-prototype', 'foreign-session', 'no-environment'] as const

export const studioDev = {
  show: event('studio-dev.show', v.object({ view, prototypeId, source: prototypeSourceSchema })),
  shown: request('studio-dev.shown', { in: v.object({ view, outcome: v.picklist(DEV_SHOWN) }), out: nothing }),
  target: request('studio-dev.target', {
    in: v.object({ session: sessionId }),
    out: v.union([
      v.object({ prototypeId, source: prototypeSourceSchema }),
      v.object({ reason: v.picklist(DEV_TARGET_REASONS) })
    ]),
    reads: true
  })
}
