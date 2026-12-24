/**
 * Der Anspruch eines Rechners auf einen Pull Request (workflows/85, ADR 0052), wie ihn die Oberfläche sieht. Er steht als
 * Markierung auf GitHub; welches Format sie hat, weiß nur der Adapter (`src/main/adapters/github-cli/claims.ts`).
 */
import * as v from 'valibot'
import { commitHash } from './git/checkout-ids'
import { PR_WATCH_REASONS } from './pull-request-watch'

/** Warum sich ein Anspruch weder lesen noch setzen lässt; `forbidden`: kein Schreibrecht im Repository. */
export const CLAIM_REASONS = [...PR_WATCH_REASONS, 'forbidden'] as const
export type ClaimReason = (typeof CLAIM_REASONS)[number]

const pullNumber = v.pipe(v.number(), v.safeInteger(), v.minValue(1))

export const pullClaimSchema = v.object({
  number: pullNumber,
  /** Das Objekt hinter der Markierung: Ein neuer Anspruch hat ein anderes. */
  tag: commitHash,
  /** Die Bezeichnung des Rechners beim Setzen; `null`, wenn sich die Markierung nicht lesen lässt. */
  machine: v.nullable(v.string()),
  /** Seit wann, in Millisekunden seit 1970. */
  since: v.nullable(v.number()),
  /** Von diesem Rechner, erkannt an seiner Kennung. */
  own: v.boolean()
})
export type PullClaim = v.InferOutput<typeof pullClaimSchema>

/** Ein Pull Request auf GitHub; das Repository muss das der Umgebung sein. */
export const claimTarget = v.object({ repository: v.string(), number: pullNumber })
export type ClaimTarget = v.InferOutput<typeof claimTarget>

/** Gibt genau den gezeigten Anspruch frei. */
export const claimRelease = v.object({ ...claimTarget.entries, tag: commitHash })
export type ClaimRelease = v.InferOutput<typeof claimRelease>

/**
 * Warum ein Pull Request auf seinen Start wartet: ein fremder Anspruch, die Grenze dieses Rechners (`limit`, workflows/86)
 * oder ein Grund von GitHub.
 */
export const claimWaitSchema = v.object({
  pull: pullNumber,
  reason: v.picklist(['claimed', 'limit', ...CLAIM_REASONS]),
  /** Nur bei `claimed`: der andere Rechner; `null`, wenn er unbekannt ist. */
  machine: v.optional(v.nullable(v.string()))
})
export type ClaimWait = v.InferOutput<typeof claimWaitSchema>
