/**
 * Vertrag für den MCP-Endpunkt (mcp-server/03, Spec Q3, Q9, Q10, Q20): Zustand lesen und ihm folgen, Start, Stopp,
 * „Token erneuern“ und der eine Hinweis beim Start. Port und „Mit der App starten“ sind Einstellungen
 * (`mcpEndpointPort`, `mcpEndpointAutoStart`) und gehen über `settings.set`. Die Gruppe „MCP-Server“ der
 * Einstellungen (Ticket 07) baut darauf auf.
 */
import * as v from 'valibot'
import { MCP_ENDPOINT_MAX_PORT, MCP_ENDPOINT_MIN_PORT, type McpEndpointState } from '../mcp/endpoint'
import { event, none, request, schemaOf } from './define'

// Port 0 kommt nur im Test vor (freier Port des Systems); die Einstellung lässt ihn nicht zu.
const port = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(MCP_ENDPOINT_MAX_PORT))

const state = schemaOf<McpEndpointState>()(
  v.variant('state', [
    v.object({ state: v.literal('off') }),
    v.object({ state: v.literal('stopped') }),
    v.object({ state: v.picklist(['starting', 'running', 'port-in-use', 'bind-failed']), port })
  ])
)

export const mcpEndpoint = {
  /** Der Zustand jetzt. */
  state: request('mcp-endpoint.state', { in: none, out: state, reads: true }),
  /** Jeder Wechsel, an alle Fenster. */
  stateChanged: event('mcp-endpoint.state-changed', state),
  /** Startet auf dem Port aus den Einstellungen; das Ergebnis ist der Zustand danach (`port-in-use` ohne Ausweichen). */
  start: request('mcp-endpoint.start', { in: none, out: state }),
  stop: request('mcp-endpoint.stop', { in: none, out: state }),
  /** Ein neuer Token des Rechners; alle offenen Verbindungen enden, der alte bekommt 401. */
  renewToken: request('mcp-endpoint.renew-token', {
    in: none,
    out: v.union([v.object({ ok: v.literal(true) }), v.object({ reason: v.literal('write-failed') })])
  }),
  /**
   * Einmal je Start der App: „Mit der App starten“ traf auf einen belegten Port (Q20). Das erste Fenster, das
   * fragt, bekommt ihn, jedes weitere `null`. Wartet, bis der Start mit der App entschieden ist.
   */
  startupHint: request('mcp-endpoint.startup-hint', {
    in: none,
    out: v.nullable(v.object({ port: v.pipe(port, v.minValue(MCP_ENDPOINT_MIN_PORT)) }))
  })
}
