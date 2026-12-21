import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import { readObjects } from '../../shared/studio/ecs-objects'
import { readGroup } from '../../shared/studio/ecs-graph'
import { createEcsRegistry } from '../../shared/studio/ecs-registry'
import {
  emptyModel,
  productCommandSchema,
  productModelSchema,
  type ProductResponse,
  type ProductCommand
} from '../../shared/studio/product-model'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { StudioProfile } from '../ports/studio-profile'
import { createEcsRevisions } from './ecs-revisions'

const version = { major: 1, minor: 0 }
const registry = createEcsRegistry()
registry.register('studio', [
  {
    owner: 'studio',
    name: 'model',
    kind: 'component',
    version,
    schema: [{ name: 'document', type: 'string' }],
    inputs: [],
    outputs: [],
    capabilities: []
  }
])
const stored = v.pipe(v.string(), v.parseJson(), productModelSchema)
const commandSchema = v.pipe(v.string(), v.parseJson(), productCommandSchema)

type Selection = Pick<StudioProfile, 'activeRule' | 'selectRule'>

export function productModel(files: EnvironmentFiles, profile: Selection, environment: AbsolutePath) {
  const versions = createEcsRevisions(
    files,
    environment,
    { environment, type: 'studio:model', id: 'product' },
    registry
  )
  const active = () => profile.activeRule(environment) ?? null
  async function load(): Promise<ProductResponse> {
    const read = await versions.read()
    if ('reason' in read)
      return read.reason === 'missing'
        ? { model: emptyModel(), expected: null, active: active() }
        : { reason: 'unavailable' }
    const { nodes, edges } = read.head.graph
    const node = nodes[0]
    if (!node || nodes.length !== 1 || node.id !== 'product' || edges.length) return { reason: 'invalid' }
    const data = registry.read(node.raw)
    if ('reason' in data) return { reason: 'incompatible' }
    const parsed = v.safeParse(stored, data.values['document'])
    if (!parsed.success) return { reason: 'invalid' }
    return { model: parsed.output, expected: read.expected, active: active() }
  }

  async function save(command: Extract<ProductCommand, { action: 'save' }>): Promise<ProductResponse> {
    const { model, origin, expected } = command
    if (!readObjects(model.objects) || model.groups.some((group) => !readGroup(group))) return { reason: 'invalid' }
    const raw = JSON.stringify({ id: 'studio:model', version, payload: { document: JSON.stringify(model) } })
    const result = await versions.edit({
      expected,
      origin,
      graph: { nodes: [{ id: 'product', raw }], edges: [] },
      selection: []
    })
    if ('reason' in result) {
      if (result.reason === 'conflict') return { reason: 'conflict' }
      return { reason: result.reason === 'too-large' ? 'full' : 'unavailable' }
    }
    return { model, expected: result.expected, active: active() }
  }
  async function activate(command: Extract<ProductCommand, { action: 'activate' }>): Promise<ProductResponse> {
    const current = await load()
    if ('reason' in current) return current
    if (
      current.expected?.version !== command.expected.version ||
      current.expected.revision !== command.expected.revision
    )
      return { reason: 'conflict' }
    const copy = current.model.copy
    if (!copy || copy.major !== version.major) return { reason: 'incompatible' }
    const selection = { gap: copy.gap, revision: current.expected.revision }
    return profile.selectRule(environment, selection) ? { ...current, active: selection } : { reason: 'unavailable' }
  }
  return async (text: string): Promise<ProductResponse> => {
    const parsed = v.safeParse(commandSchema, text)
    if (!parsed.success) return { reason: 'invalid' }
    const command = parsed.output
    switch (command.action) {
      case 'load':
        return load()
      case 'save':
        return save(command)
      case 'activate':
        return activate(command)
      case 'reset':
        return profile.selectRule(environment, null) ? load() : { reason: 'unavailable' }
    }
  }
}
