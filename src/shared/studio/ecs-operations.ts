import * as v from 'valibot'
import { markingGapSchema, markingInputError, operatorVersion } from './marking-contract'
import { markingTable } from './marking-definition'
import { candidateDefinition, markingDefinition, compileMarking } from './marking-rule'
import { copyMarkingDraft, readMarkingDraft } from './marking-draft'
import { replayMarking } from './marking-replay'

// Öffentliche Definitionen und ausdrücklich übergebene Daten. Keine Projektauflösung,
// keine Aktivierung und keine implizite Berechtigung durch einen Werkzeugnamen.
const version = v.optional(v.literal(1))
const revision = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(2147483646))
const source = v.optional(v.strictObject({ revision, draft: v.pipe(v.string(), v.maxLength(64000)) }))
const score = v.pipe(v.number(), v.minValue(0), v.maxValue(100))
const probe = v.strictObject({ version, source, top: score, second: v.nullable(score), keyed: v.boolean() })
const list = v.strictObject({ version })
const inspect = v.strictObject({ version, source, id: v.optional(v.picklist(['studio:candidate', markingTable.id])) })
const edit = v.strictObject({ version, source, expectedRevision: revision, gap: markingGapSchema })
const replay = v.strictObject({ version, record: v.pipe(v.string(), v.maxLength(65536)) })
const inputs = { list, inspect, edit, simulate: probe, explain: probe, replay }
type Verb = keyof typeof inputs
type Input = v.InferOutput<(typeof inputs)[Verb]>
const descriptions: Record<Verb, string> = {
  list: 'List the public Studio marking definitions.',
  inspect: 'Inspect the built-in marking table or a supplied draft.',
  edit: 'Return a revised draft with a new minimum gap. Does not write or activate it.',
  simulate: 'Simulate a marking decision on explicit scores.',
  explain: 'Explain a marking decision with the matching row and ordered checks.',
  replay: 'Verify a recorded decision using only its saved inputs.'
}

function operation(verb: Verb) {
  return {
    id: `ecs.${verb}`,
    cli: verb,
    tool: `ecs_${verb}`,
    input: inputs[verb],
    description: descriptions[verb],
    version: 1,
    scope: 'public-input',
    effect: 'read',
    window: false
  } as const
}
export const ecsOperations = Object.keys(inputs)
  .filter((key): key is Verb => Object.hasOwn(inputs, key))
  .map(operation)

const base = { version: 1, id: markingTable.id, operators: operatorVersion } as const
const invalid = { reason: 'invalid' } as const
function evaluate(input: Input) {
  const supplied = 'source' in input ? input.source : undefined
  if ('id' in input && input.id === 'studio:candidate') {
    if (supplied || !candidateDefinition) return invalid
    return { ok: true, result: { ...base, id: input.id, definition: structuredClone(candidateDefinition) } } as const
  }
  const draft = readMarkingDraft(supplied?.draft ?? copyMarkingDraft(markingTable.parameters.gap))
  if (!draft) return invalid
  const current = supplied?.revision ?? 0
  if ('gap' in input) {
    if (current === 2147483646) return invalid
    if (input.expectedRevision !== current) return { reason: 'conflict' } as const
    const table = { ...draft.table, parameters: { ...draft.table.parameters, gap: input.gap } }
    const raw = JSON.stringify({ ...draft, table })
    if (!readMarkingDraft(raw)) return invalid
    return { ok: true, result: { ...base, source: { revision: current + 1, draft: raw } } } as const
  }
  if (!('top' in input)) return { ok: true, result: { ...base, revision: current, table: draft.table } } as const
  const second = input.second ?? undefined
  if (markingInputError(input.top, second, input.keyed, draft.table.parameters.gap)) return invalid
  const plan = compileMarking(draft.table, draft.operators)
  if ('reason' in plan) return invalid
  return { ok: true, result: { ...base, revision: current, ...plan.explain(input.top, second, input.keyed) } } as const
}

const handlers = {
  list: () =>
    ({
      ok: true,
      result: {
        ...base,
        definitions: [candidateDefinition, markingDefinition].flatMap((item) =>
          item ? [{ id: item.owner + ':' + item.name, kind: item.kind, version: { ...item.version } }] : []
        )
      }
    }) as const,
  inspect: evaluate,
  edit: evaluate,
  simulate: evaluate,
  explain: evaluate,
  replay: (input: Input) => {
    if (!('record' in input)) return invalid
    const result = replayMarking(input.record)
    if (result.reason !== undefined) return { reason: result.reason } as const
    return { ok: true, result: { ...base, ...result.value } } as const
  }
} satisfies Record<Verb, (input: Input) => unknown>

export function callEcs(id: string, input: unknown) {
  const entry = ecsOperations.find((item) => item.id === id)
  if (!entry) return { reason: 'unknown-operation' } as const
  const read = v.safeParse(entry.input, input)
  if (!read.success) return invalid
  return handlers[entry.cli](read.output)
}

/** Die CLI wählt ausschließlich das Verb. Es gibt keinen Dateizugriff über Argumente. */
export function ecsCli(args: readonly string[]) {
  const entry = ecsOperations.find((item) => item.cli === args[0])
  if (!entry) return { reason: 'unknown-operation' } as const
  if (args.length > 2) return invalid
  const input = v.safeParse(v.pipe(v.string(), v.maxLength(160000), v.parseJson()), args[1] ?? '{}')
  return input.success ? callEcs(entry.id, input.output) : invalid
}
