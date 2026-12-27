/**
 * Vertrag für die benannten Client-Tokens fremder Clients in den Einstellungen (agenten-zugriff/15, Q3): auflisten,
 * anlegen mit Name, widerrufen. Die Umgebung ist immer die des rufenden Fensters, nie eine Angabe der Oberfläche.
 * Anlegen und Widerrufen gibt die Route als Operationen „nur der Mensch“ an das Tor (agenten-zugriff/44).
 * Ohne `clients`: Nur ein Fenster ruft diese Einträge, nie der Erweiterungs-Host oder ein lokaler Client. Die
 * CLI geht einen eigenen Weg an der lokalen Tür (`minimap token`, ADR 0059). Den Klartext gibt nur `create` zurück, genau einmal; die Liste kennt nur die gekürzte Form.
 */
import * as v from 'valibot'
import { clientIdSchema } from '../agent-api/caller'
import { clientTokenRowSchema, type ClientTokenRow } from '../agent-api/operations/decide-who-has-access'
import { event, none, request } from './define'

export type { ClientTokenRow }

/** Warum Anlegen nicht ging; eine geschlossene Menge. */
export const CREATE_CLIENT_TOKEN_REASONS = ['invalid-name', 'not-loaded', 'write-failed', 'no-environment'] as const
export type CreateClientTokenReason = (typeof CREATE_CLIENT_TOKEN_REASONS)[number]

/** Warum Widerrufen nicht ging; `unknown-client` auch für ein Token einer anderen Umgebung. */
export const REVOKE_CLIENT_TOKEN_REASONS = ['unknown-client', 'not-loaded', 'write-failed', 'no-environment'] as const
export type RevokeClientTokenReason = (typeof REVOKE_CLIENT_TOKEN_REASONS)[number]

export const clientTokens = {
  /**
   * Die Client-Tokens der Umgebung dieses Fensters, älteste zuerst. `not-loaded`: Ihre Datei ist unlesbar, keines gilt
   * (E136, app-rahmen/143).
   */
  list: request('client-tokens.list', {
    in: none,
    out: v.union([v.array(clientTokenRowSchema), v.object({ reason: v.literal('not-loaded') })]),
    reads: true
  }),
  /** „Anlegen“: nur auf Klick des Nutzers; der Klartext kommt nur hier. Den Namen prüft der Hauptprozess. */
  create: request('client-tokens.create', {
    in: v.object({ name: v.pipe(v.string(), v.maxLength(200)) }),
    out: v.union([
      v.object({ token: v.string(), entry: clientTokenRowSchema }),
      v.object({ reason: v.picklist(CREATE_CLIENT_TOKEN_REASONS) })
    ])
  }),
  /** „Widerrufen“: ab sofort ungültig, jeder Zugriff des Clients endet. */
  revoke: request('client-tokens.revoke', {
    in: v.object({ clientId: clientIdSchema }),
    out: v.union([v.object({ ok: v.literal(true) }), v.object({ reason: v.picklist(REVOKE_CLIENT_TOKEN_REASONS) })])
  }),
  /**
   * Ein Token kam dazu oder ist widerrufen, auch aus einem anderen Fenster oder mit `minimap token`: die Liste der Umgebung dieses Fensters,
   * wie `list` sie gibt (Zustand, architecture/135).
   */
  changed: event('client-tokens.changed', v.array(clientTokenRowSchema), { role: 'state' })
}
