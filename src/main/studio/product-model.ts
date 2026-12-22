import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import { markingTable } from '../../shared/studio/marking-definition'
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

const modelVersion = { major: 1, minor: 0 }
const registry = createEcsRegistry()
registry.register('studio', [
  {
    owner: 'studio',
    name: 'model',
    kind: 'component',
    version: modelVersion,
    schema: [{ name: 'document', type: 'string' }],
    inputs: [],
    outputs: [],
    capabilities: []
  }
])
const stored = v.pipe(v.string(), v.parseJson(), productModelSchema)
const commandSchema = v.pipe(v.string(), v.parseJson(), productCommandSchema)

type Selection = Pick<StudioProfile, 'activeRule' | 'selectRule'>

function documentOf(raw: string | undefined) {
  if (!raw) return
  const data = registry.read(raw)
  if ('reason' in data) return
  const parsed = v.safeParse(stored, data.values['document'])
  if (parsed.success && readObjects(parsed.output.objects)) return parsed.output
}

type VersionList = Array<{ graph: { nodes: Array<{ id: string; raw: string }> } }>
// Nur die ausgelieferte Definition ist ausführbar. Das Profil bindet die
// Auswahl an deren Inhalt. Eine geänderte Tabelle benötigt eine neue Freigabe.
function binding(files: EnvironmentFiles, gap: number) {
  return files.hash.sha256OfText(JSON.stringify([markingTable, gap]))
}
function confirmed(files: EnvironmentFiles, choice: ReturnType<Selection['activeRule']>, history: VersionList) {
  if (!choice) return null
  const node = history[choice.revision - 1]?.graph.nodes[0]
  const copy = node?.id === 'product' && documentOf(node.raw)?.copy
  if (!copy || copy.major !== markingTable.version.major || copy.gap !== choice.gap) return null
  const compatible =
    choice.definition === undefined
      ? markingTable.version.major === 1 && markingTable.version.minor === 0
      : choice.definition === binding(files, copy.gap)
  return compatible ? { gap: choice.gap, revision: choice.revision } : null
}

function revisions(files: EnvironmentFiles, environment: AbsolutePath) {
  return createEcsRevisions(files, environment, { environment, type: 'studio:model', id: 'product' }, registry)
}

/** Eine lokale Auswahl bleibt nur wirksam, solange ihre Projektfassung noch vorhanden ist. */
export async function activeMarking(files: EnvironmentFiles, profile: Selection, environment: AbsolutePath) {
  const selection = profile.activeRule(environment)
  if (!selection) return
  const read = await revisions(files, environment).read()
  return 'reason' in read ? undefined : confirmed(files, selection, read.revisions)?.gap
}

export function productModel(files: EnvironmentFiles, profile: Selection, environment: AbsolutePath) {
  const versions = revisions(files, environment)
  const active = (history: VersionList) => confirmed(files, profile.activeRule(environment), history)
  async function load(): Promise<ProductResponse> {
    const read = await versions.read()
    if ('reason' in read)
      return read.reason === 'missing'
        ? { model: emptyModel(), expected: null, active: null }
        : { reason: 'unavailable' }
    const { nodes, edges } = read.head.graph
    const node = nodes[0]
    if (!node || nodes.length !== 1 || node.id !== 'product' || edges.length) return { reason: 'invalid' }
    const model = documentOf(node.raw)
    if (!model) return { reason: 'invalid' }
    return { model, expected: read.expected, active: active(read.revisions) }
  }

  async function save(command: Extract<ProductCommand, { action: 'save' }>): Promise<ProductResponse> {
    const { model, origin, expected } = command
    if (!readObjects(model.objects) || model.groups.some((group) => !readGroup(group))) return { reason: 'invalid' }
    const raw = JSON.stringify({
      id: 'studio:model',
      version: modelVersion,
      payload: { document: JSON.stringify(model) }
    })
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
    return { model, expected: result.expected, active: active(result.revisions) }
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
    if (!copy || copy.major !== markingTable.version.major) return { reason: 'incompatible' }
    const selection = { gap: copy.gap, revision: current.expected.revision }
    return profile.selectRule(environment, { ...selection, definition: binding(files, selection.gap) })
      ? { ...current, active: selection }
      : { reason: 'unavailable' }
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
      case 'reset': {
        const current = await load()
        if ('reason' in current) return current
        return profile.selectRule(environment, null) ? { ...current, active: null } : { reason: 'unavailable' }
      }
    }
  }
}
