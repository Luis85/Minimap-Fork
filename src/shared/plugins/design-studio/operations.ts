/**
 * Lesen im Studio (design-studio/30). Die Momentaufnahme und jeder folgende Stand verwenden dasselbe Schema
 * wie das Fenster. Nur die Freigabe des Prüftabs gehört zu einem Fenster statt zur ganzen Umgebung.
 */
import * as v from 'valibot'
import { defineOperation } from '../../agent-api/define-operation'
import { windowReferenceSchema } from '../../agent-api/view'
import { studio } from '../../contract/studio'
import { studioCheck as checks } from '../../contract/studio-check'
import { studioDev } from '../../contract/studio-dev'
import { studioHandoffs as handoffs } from '../../contract/studio-handoffs'
import { studioNotes as notes } from '../../contract/studio-notes'

const read = { useCase: 'read-studio', access: 'see', effect: 'read', needsApp: true, reasons: {} } as const
const watch = { ...read, kind: 'stream', input: v.strictObject({}) } as const

export const studioPrototypesStream = defineOperation({
  ...watch,
  id: 'design-studio.prototypes',
  snapshot: studio.snapshot.value,
  change: studio.snapshot.value,
  description: 'List the prototypes of your environment and follow changes. Each update replaces the full list.'
})

export const studioNotesStream = defineOperation({
  ...watch,
  id: 'design-studio.notes',
  snapshot: notes.snapshot.value,
  change: notes.snapshot.value,
  description: 'List feedback on prototypes in your environment and follow changes. Each update replaces the full list.'
})

export const studioHandoffsStream = defineOperation({
  ...watch,
  id: 'design-studio.handoffs',
  snapshot: handoffs.snapshot.value,
  change: handoffs.snapshot.value,
  description:
    'List studio handoffs and their delivery records in your environment and follow changes. Each update replaces the full list.'
})

export const studioResolveSource = defineOperation({
  ...read,
  id: 'design-studio.resolve-source',
  input: v.strictObject(studio.resolveSource.input.entries),
  output: studio.resolveSource.output,
  description:
    'Resolve one prototype to a file and its working directory or a development URL. A prototype may have no source or be gone.',
  example: { id: 'pr-01m9fh5nt0garhjtdh' }
})

export const studioDevTarget = defineOperation({
  ...read,
  id: 'design-studio.dev-target',
  input: v.strictObject(studioDev.target.input.entries),
  output: studioDev.target.output,
  description:
    'Read the Dev Browser target for a session in your environment and whether its agent has the studio tool.'
})

export const studioCheckStream = defineOperation({
  ...watch,
  id: 'design-studio.check',
  access: 'view',
  input: v.strictObject({ window: v.optional(windowReferenceSchema.entries.windowId) }),
  snapshot: checks.show.output,
  change: checks.changed.value,
  reasons: { 'no-window': 'absent' },
  description:
    'Read and follow check tab approval for a window of your environment. Each update replaces the previous state. No approval is null. no-window: no matching window.'
})

export const studioStreamOperations = [studioPrototypesStream, studioNotesStream, studioHandoffsStream] as const
export const studioCallOperations = [studioResolveSource, studioDevTarget, studioCheckStream] as const

// Einmalige Abfragen und Ströme teilen Eingabe, Stufe und Schema der Momentaufnahme.
const snapshots = [
  defineOperation({
    ...read,
    id: 'design-studio.read-prototypes',
    input: studioPrototypesStream.input,
    output: studioPrototypesStream.snapshot,
    description: 'List the current prototypes of your environment once, including unregistered click dummies.'
  }),
  defineOperation({
    ...read,
    id: 'design-studio.read-notes',
    input: studioNotesStream.input,
    output: studioNotesStream.snapshot,
    description: 'List the current feedback on prototypes in your environment once.'
  }),
  defineOperation({
    ...read,
    id: 'design-studio.read-handoffs',
    input: studioHandoffsStream.input,
    output: studioHandoffsStream.snapshot,
    description: 'List the current studio handoffs and their delivery records in your environment once.'
  }),
  defineOperation({
    ...read,
    id: 'design-studio.read-check',
    access: studioCheckStream.access,
    reasons: studioCheckStream.reasons,
    input: studioCheckStream.input,
    output: studioCheckStream.snapshot,
    description:
      'Read one window’s check tab approval in your environment. Returns null when no approval exists. no-window: no matching window.'
  })
] as const

export const studioOperations = [...studioStreamOperations, ...studioCallOperations, ...snapshots] as const
