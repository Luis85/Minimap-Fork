/**
 * Anwendungsfall „Entscheiden, wer Zugriff hat“ (agenten-zugriff/44): `access.grant` beantwortet eine offene Anfrage mit
 * „Erteilen“, `access.pre-grant` setzt die Stufe ohne Frist („Vorab erteilt“), `client-tokens.create` und
 * `client-tokens.revoke` verwalten die benannten Tokens fremder Clients. Alle vier löst nur der Mensch am Fenster aus:
 * Kein Agent gibt sich selbst Rechte. Rein.
 *
 * Die Umgebung ist immer die des Fensters. Keine Eingabe nennt eine, und ein unbekanntes Feld ist ungültig. Die Befehle
 * `minimap token …` sind etwas anderes: eigene Rahmen der lokalen Tür (ADR 0059).
 */
import * as v from 'valibot'
import { ACCESS_LEVELS } from '../access'
import { accessHolderSchema, grantInputSchema } from '../access-overview'
import { clientIdSchema } from '../caller'
import { defineOperation } from '../define-operation'

/** Was die vier gemeinsam haben. */
const decision = {
  useCase: 'decide-who-has-access',
  access: 'control',
  effect: 'write',
  needsApp: true,
  callers: 'human'
} as const

const done = v.strictObject({})
const FOR_THE_HUMAN = 'For the human only, in the Minimap window: '

/** Ein Client-Token, wie die Liste es zeigt: ohne Hash, ohne Token, ohne Umgebung (die des Fensters). */
export const clientTokenRowSchema = v.object({
  clientId: clientIdSchema,
  name: v.string(),
  /** Vorsilbe und vier Zeichen (`shortToken`). */
  hint: v.string(),
  /** Millisekunden seit 1970. */
  createdAt: v.number()
})
export type ClientTokenRow = v.InferOutput<typeof clientTokenRowSchema>

export const accessGrant = defineOperation({
  ...decision,
  id: 'access.grant',
  input: v.strictObject(grantInputSchema.entries),
  output: done,
  reasons: { 'no-request': 'absent', 'above-request': 'other', 'not-recorded': 'other' },
  description:
    `${FOR_THE_HUMAN}answers an open access request of an agent or client ("holder") with a level, at most the ` +
    'requested one, and a duration. no-request: there is no open request. above-request: more than was requested. ' +
    'not-recorded: the journal of access grants cannot be written, nothing was granted.'
})

export const accessPreGrant = defineOperation({
  ...decision,
  id: 'access.pre-grant',
  input: v.strictObject({ holder: accessHolderSchema, level: v.picklist(ACCESS_LEVELS) }),
  output: done,
  reasons: { 'not-recorded': 'other', 'not-saved': 'other' },
  description:
    `${FOR_THE_HUMAN}sets the level an agent or client ("holder") has without a time limit, also raising or ` +
    'lowering it; "off" takes access away. not-recorded: the journal of access grants cannot be written, a higher ' +
    'level does not apply. not-saved: the settings cannot be saved, a higher level does not apply.'
})

export const clientTokensCreate = defineOperation({
  ...decision,
  id: 'client-tokens.create',
  idempotent: false,
  input: v.strictObject({ name: v.pipe(v.string(), v.maxLength(200)) }),
  /** Der Klartext steht nur hier, einmal: in keinem Protokoll, keiner Überwachung, keinem Ereignis, nicht im Journal. */
  output: v.strictObject({ token: v.string(), entry: clientTokenRowSchema }),
  reasons: { 'invalid-name': 'other', 'not-loaded': 'other', 'write-failed': 'other' },
  description:
    `${FOR_THE_HUMAN}creates a named token for a client that Minimap did not start. The reply is the only place that ` +
    'ever shows the token. The token alone gives no access. invalid-name: the name is empty or too long. not-loaded: ' +
    'the stored tokens cannot be read. write-failed: the token could not be stored, it does not exist.'
})

export const clientTokensRevoke = defineOperation({
  ...decision,
  id: 'client-tokens.revoke',
  input: v.strictObject({ clientId: clientIdSchema }),
  output: done,
  reasons: { 'unknown-client': 'absent', 'not-loaded': 'other', 'write-failed': 'other' },
  description:
    `${FOR_THE_HUMAN}revokes the token of a client; its access ends at once. unknown-client: no such token in this ` +
    'environment. not-loaded: the stored tokens cannot be read. write-failed: revoked, but not stored; the token ' +
    'works again after a restart.'
})
