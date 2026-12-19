import * as v from 'valibot'
import type { NativeEvent, NativeSnapshot } from './native-session'

/**
 * Eine Erlaubnis „Für diese Session erlauben“ (G15): gilt je Art der Anfrage bis zum Schließen der Session und wird
 * nie gespeichert. Heute nur für Dateiänderungen; Befehle und Fragen bleiben einmalig (G2, G3). Die Tickets 10 und 11
 * ergänzen eine Variante je Werkzeug, etwa `{ kind: 'tool', name }`.
 */
export const nativeGrant = v.variant('kind', [v.strictObject({ kind: v.literal('file') })])
export type NativeGrant = v.InferOutput<typeof nativeGrant>

type Request = Pick<Extract<NativeSnapshot, { phase: 'active' }>['pending'][number], 'kind'>

/** Die Erlaubnis, die eine Anfrage für die Session erteilen kann, oder keine. */
export function grantFor(request: Request): NativeGrant | undefined {
  return request.kind === 'file' ? { kind: 'file' } : undefined
}

function sameGrant(one: NativeGrant, other: NativeGrant) {
  return one.kind === other.kind
}

export function granted(grants: readonly NativeGrant[], request: Request): boolean {
  const grant = grantFor(request)
  return !!grant && grants.some((item) => sameGrant(item, grant))
}

/**
 * Der Stand der Erlaubnisse nach einem bestätigten Ereignis: Erst das bestätigte Ende einer Anfrage mit der neuen
 * Entscheidung erteilt sie, nur das Schließen der Session nimmt sie zurück. `state` ist der Stand vor dem Ereignis.
 */
export function nextGrants(
  grants: readonly NativeGrant[],
  state: NativeSnapshot,
  event: NativeEvent
): readonly NativeGrant[] {
  if (event.kind === 'closed') return grants.length ? [] : grants
  if (event.kind !== 'resolved' || event.decision !== 'approve-session' || state.phase !== 'active') return grants
  const request = state.pending.find((item) => item.requestId === event.requestId && item.actionId === event.actionId)
  const grant = request && grantFor(request)
  if (!grant || grants.some((item) => sameGrant(item, grant))) return grants
  return [...grants, grant]
}
