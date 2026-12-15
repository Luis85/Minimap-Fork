import * as v from 'valibot'
import { FILE_REASONS, type FileReason, type Refused } from '../file-problem'
import { request, schemaOf } from './define'
import { filledPath } from './values'

const required = v.pipe(v.string(), v.regex(/\S/), v.maxLength(4000))
export const personaProfile = v.strictObject({
  id: v.pipe(v.string(), v.uuid(), v.regex(/^[a-f0-9-]+$/)),
  name: required,
  role: required,
  goal: required,
  conditions: required
})
const item = v.strictObject({ profile: personaProfile, version: v.string() })
const reason = v.picklist([...FILE_REASONS, 'unavailable'])
const refusal = v.object({ reason })
export type PersonaProfile = v.InferOutput<typeof personaProfile>
export type PersonaItem = v.InferOutput<typeof item>
export type PersonaFailure = Refused<FileReason | 'unavailable'>
export type PersonaList = { items: PersonaItem[]; problems: string[] } | PersonaFailure
export type PersonaSave = { profile: PersonaProfile; version: string } | PersonaFailure
const scope = { environment: filledPath }
export const personas = {
  list: request('personas.list', {
    in: v.strictObject(scope),
    out: schemaOf<PersonaList>()(v.union([v.object({ items: v.array(item), problems: v.array(v.string()) }), refusal])),
    reads: true
  }),
  save: request('personas.save', {
    in: v.strictObject({ ...scope, profile: personaProfile, version: v.nullable(v.string()) }),
    out: schemaOf<PersonaSave>()(v.union([item, refusal]))
  })
}
