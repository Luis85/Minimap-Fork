/** Vertrag für Sandbox-Projekte (ADR 0045). */
import * as v from 'valibot'
import { SANDBOX_FAILURES, type SandboxReply } from '../sandbox/model'
import { none, request, schemaOf } from './define'

const reply = schemaOf<SandboxReply>()(
  v.union([v.object({ created: v.literal(true) }), v.object({ reason: v.picklist(SANDBOX_FAILURES) })])
)

export const sandbox = {
  /** Legt eine Sandbox an und öffnet sie wie `environments.open`: Danach schließt sich das fragende Fenster. */
  create: request('sandbox.create', { in: none, out: reply }),
  /** Wie `create`, aber das fragende Fenster bleibt offen (Umschalter der Titelzeile). */
  createBeside: request('sandbox.create-beside', { in: none, out: reply })
}
