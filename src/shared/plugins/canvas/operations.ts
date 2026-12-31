import * as v from 'valibot'
import { defineOperation } from '../../agent-api/define-operation'
import { kinds, roles, relations } from '../../diagrams/uml/catalog'
import { umlSchema } from '../../diagrams/uml/model'

const read = defineOperation({
  id: 'canvas.uml',
  useCase: 'draw-a-diagram',
  access: 'see',
  effect: 'read',
  needsApp: true,
  input: v.strictObject({ kind: v.exactOptional(v.picklist(kinds)) }),
  output: v.object({
    kinds: v.array(v.picklist(kinds)),
    elements: v.optional(v.array(v.picklist(roles))),
    links: v.optional(v.array(v.picklist(relations))),
    example: v.optional(umlSchema)
  }),
  reasons: { 'model-invalid': 'other' },
  description:
    'List all 14 UML diagram kinds for an editable project whiteboard. Supply kind to get allowed elements, links and an example model for canvas.draw-uml.',
  example: { kind: 'sequence' }
})
const draw = defineOperation({
  id: 'canvas.draw-uml',
  useCase: 'draw-a-diagram',
  access: 'control',
  effect: 'write',
  needsApp: true,
  idempotent: false,
  input: v.strictObject({ name: v.string(), model: umlSchema }),
  output: v.object({ path: v.string(), title: v.string() }),
  reasons: { 'model-invalid': 'other', 'invalid-name': 'other', exists: 'conflict', 'write-failed': 'other' },
  description:
    'Draw a new editable UML project whiteboard in the configured folder. Use canvas.uml for an example. name is a new file stem without extension. Never overwrites. Use unique ids, short labels, details for members, optional at [column,row]. Order messages by time. Return the path to the user.'
})
export const canvasOperations = [read, draw] as const
