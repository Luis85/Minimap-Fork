/**
 * Ein Strom der Agenten-API im Fenster (agenten-zugriff/43): abonnieren, Elemente, abbestellen, durch dasselbe Tor und
 * mit derselben Folge wie an der lokalen Tür (agenten-zugriff/38): zuerst die Momentaufnahme, dann die Änderungen, am
 * Ende genau ein letztes Element. Das Fenster vergibt die Kennung des Abonnements und meldet sich mit ihr an
 * `onElement` an, bevor es abonniert; so geht zwischen beidem nichts verloren.
 *
 * Es ist höchstens ein Element unterwegs: Das nächste kommt nach `taken`. Bleibt das Fenster zurück, wartet der Rest im
 * begrenzten Puffer des Tors, und ist der voll, folgt eine neue Momentaufnahme mit `missed`. Schließt das Fenster, lädt
 * es neu oder stürzt es ab, enden seine Abonnements.
 *
 * Ein Eintrag für jeden Strom, denn der Katalog hat noch keinen: Eingabe, Momentaufnahme und Änderung prüft das Tor
 * nach der Operation, der Vertrag nur ihre Form.
 */
import * as v from 'valibot'
import { event, message, request } from './define'

/** So viele Zeichen JSON trägt die Eingabe eines Abonnements höchstens. */
const MAX_INPUT = 100_000

const subscription = v.pipe(v.string(), v.uuid())
const seq = v.number()
/** Ein Grund aus dem Katalog der Operation (`AgentApiReason` und ihre eigenen). */
const reason = v.string()

const element = v.union([
  v.object({ seq, missed: v.exactOptional(v.literal(true)), snapshot: v.unknown() }),
  v.object({ seq, change: v.unknown() }),
  v.object({ ended: v.literal(true) }),
  v.object({ reason })
])

export const operationStreams = {
  /**
   * Abonniert den Strom `operation`. Ohne Abonnement kommt ein Grund: der des Tors, `no-environment` auf der Startseite,
   * `too-many-streams` über der Grenze je Fenster, `invalid-input` für eine Kennung, die schon läuft.
   */
  subscribe: request('operation-streams.subscribe', {
    in: v.object({
      subscription,
      operation: v.pipe(v.string(), v.maxLength(128)),
      input: v.pipe(
        v.record(v.string(), v.unknown()),
        // Zyklische oder nicht serialisierbare Eingaben ablehnen, statt zu werfen.
        v.check((value) => {
          try {
            return JSON.stringify(value).length <= MAX_INPUT
          } catch {
            return false
          }
        })
      )
    }),
    out: v.union([v.object({ ok: v.literal(true) }), v.object({ reason })]),
    reads: true
  }),
  /** Ein Element eines Abonnements dieses Fensters; `ended` und `reason` sind immer das letzte. */
  element: event('operation-streams.element', v.object({ subscription, element }), {
    key: 'subscription',
    role: 'stream'
  }),
  /** Das Fenster hat das letzte Element verarbeitet; erst danach kommt das nächste. */
  taken: message('operation-streams.taken', { in: v.object({ subscription }), reads: true }),
  /** Bestellt ab; als letztes Element kommt `ended`. */
  unsubscribe: message('operation-streams.unsubscribe', { in: v.object({ subscription }), reads: true })
}
