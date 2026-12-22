/** Vertrag für Sandbox-Projekte (ADR 0045). */
import * as v from 'valibot'
import type { SandboxChangesReply } from '../sandbox/changes'
import { SANDBOX_FAILURES, type SandboxReply } from '../sandbox/model'
import { event, none, request, schemaOf } from './define'
import { filledPath } from './values'

const reply = schemaOf<SandboxReply>()(
  v.union([v.object({ created: v.literal(true) }), v.object({ reason: v.picklist(SANDBOX_FAILURES) })])
)

const count = v.pipe(v.number(), v.integer(), v.minValue(0))

const changes = schemaOf<SandboxChangesReply>()(
  v.union([
    v.object({ commits: count, stashes: count, files: count, worktrees: count, total: count }),
    v.object({ reason: v.literal('unknown') })
  ])
)

/** Die Namen der Sandboxes, die vor dem Beenden noch umziehen; leer: keine. */
const moving = v.array(v.string())

export const sandbox = {
  /** Legt eine Sandbox an und öffnet sie wie `environments.open`: Danach schließt sich das fragende Fenster. */
  create: request('sandbox.create', { in: none, out: reply }),
  /** Wie `create`, aber das fragende Fenster bleibt offen (Umschalter der Titelzeile). */
  createBeside: request('sandbox.create-beside', { in: none, out: reply }),
  /** Was an dieser Sandbox der zuletzt geöffneten Ordner seit ihrem ersten Commit anders ist; sonst `unknown`. */
  changes: request('sandbox.changes', { in: filledPath, out: changes, reads: true }),
  /** Welche Sandboxes gerade umziehen: Ein Fenster kann erst währenddessen entstehen. */
  moving: request('sandbox.moving', { in: none, out: moving, reads: true }),
  movingChanged: event('sandbox.moving-changed', moving, { role: 'state' })
}
