import * as v from 'valibot'
import { nativeCapabilities } from './native-provider'
import { identifier, nativeReason, options, profile } from './native-values'

export const instanceId = v.pipe(v.string(), v.regex(/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/), v.brand('InstanceId'))
export const providerTarget = v.strictObject({ instanceId, kind: v.picklist(['terminal', 'native']) })
export type ProviderTarget = v.InferOutput<typeof providerTarget>

const terminalOptions = v.strictObject({ model: v.optional(identifier), effort: v.optional(identifier) })
export type TerminalOptions = v.InferOutput<typeof terminalOptions>
export const offerRequest = v.variant('kind', [
  v.strictObject({ instanceId, kind: v.literal('terminal'), options: v.optional(terminalOptions) }),
  v.strictObject({ instanceId, kind: v.literal('native'), options: v.optional(options) })
])
export type OfferRequest = v.InferOutput<typeof offerRequest>

export const terminalCatalogue = v.strictObject({ models: nativeCapabilities.entries.models })
const choices = v.strictObject({ ...terminalCatalogue.entries, profiles: v.array(profile) })
const reason = v.picklist([
  ...nativeReason.options,
  'checking',
  'invalid-options',
  'unknown-target',
  'missing-environment'
])
export const providerOffer = v.union([
  v.strictObject({
    value: v.strictObject({
      target: providerTarget,
      state: v.literal('ready'),
      actions: v.strictTuple([v.literal('start')]),
      options: choices
    })
  }),
  v.strictObject({ reason })
])
export type ProviderOffer = v.InferOutput<typeof providerOffer>

export function acceptsOptions(input: OfferRequest, offered: v.InferOutput<typeof choices>): boolean {
  if (input.kind === 'native' && input.options && !offered.profiles.includes(input.options.profile)) return false
  const { model, effort } = input.options ?? {}
  if (!model) return !effort
  const selected = offered.models.find((item) => item.id === model)
  return !!selected && (!effort || selected.efforts.includes(effort))
}
