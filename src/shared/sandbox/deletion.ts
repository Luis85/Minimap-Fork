/** Das Löschen einer Sandbox (ADR 0045): die Gründe, aus denen sie bleibt. */
import * as v from 'valibot'
import type { Refused } from '../file-problem'
import { createdAtSchema } from './model'

/**
 * `not-sandbox`: keine gültige Markierung dieses Profils. `outside-root`: liegt nicht direkt im Sandbox-Ordner.
 * `foreign-writer`: Dort läuft etwas, das Minimap nicht selbst gestartet hat, oder es lässt sich nicht nachsehen.
 * `busy`: Eigenes endete nicht rechtzeitig, oder ein Programm hält den Ordner.
 */
const DELETION_REFUSALS = ['not-sandbox', 'outside-root', 'foreign-writer', 'busy', 'failed'] as const

export type DeletionRefusal = (typeof DELETION_REFUSALS)[number]

/** `remainder`: Die Sandbox ist weg, Teile liegen noch als `.loeschen-<Kennung>` im Sandbox-Ordner. */
export type DeletionResult = { deleted: true; remainder: boolean } | Refused<DeletionRefusal>

/** Warum und wann das Löschen zuletzt nicht ging, für „Nicht gelöscht: …“ auf dem Startbildschirm. */
export const notDeletedSchema = v.object({ reason: v.picklist(DELETION_REFUSALS), at: createdAtSchema })

export type NotDeleted = v.InferOutput<typeof notDeletedSchema>
