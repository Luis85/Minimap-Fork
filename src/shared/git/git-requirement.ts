import * as v from 'valibot'
import type { AgentStream } from '../agent-api/define-operation'

/** Git ist eine Voraussetzung für die Entwicklung, ein Repository ist es nicht. */
const gitInstallation = v.object({
  state: v.picklist(['ready', 'missing', 'too-old', 'unusable']),
  file: v.nullable(v.string()),
  version: v.nullable(v.string())
})
export type GitInstallation = v.InferOutput<typeof gitInstallation>

export const gitRequirement = v.object({
  installation: gitInstallation,
  repository: v.picklist(['unchecked', 'ready', 'no-repo', 'no-commits', 'untrusted', 'unavailable'])
})
export type GitRequirement = v.InferOutput<typeof gitRequirement>

/** Die Eingabe von `git.watch-requirement`; `refresh` prüft die Installation einmal neu. */
export const requirementQuery = v.strictObject({ refresh: v.optional(v.boolean(), false) })

/** Der Strom, wie die Oberfläche ihn abonniert: Der Kern dort importiert die Erweiterung Git nicht. */
export type GitRequirementStream = AgentStream<
  'git.watch-requirement',
  typeof requirementQuery,
  typeof gitRequirement,
  typeof gitRequirement,
  never
>
