/**
 * Was das Handy über das Update der App beim Entwickeln erfährt (remote-control/122). Der Dienst schreibt es
 * (`scripts/lib/app-dienst.mjs`), die App liest es nur vor.
 */
import * as v from 'valibot'

const commit = v.pipe(v.string(), v.regex(/^[0-9a-f]{40,64}$/))

export const remoteUpdate = v.object({
  /** `target` lief nicht; seitdem läuft wieder `running`. */
  failed: v.optional(v.object({ target: commit, running: commit })),
  /** Warum kein neuer Stand kommt, bis jemand am Rechner eingreift. */
  held: v.optional(v.picklist(['branch', 'changes', 'commits', 'rewritten', 'dependencies', 'paused', 'backup']))
})
export type RemoteUpdate = v.InferOutput<typeof remoteUpdate>
