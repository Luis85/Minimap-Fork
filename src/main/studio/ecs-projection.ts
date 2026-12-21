import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import {
  ecsObjectSchema,
  ecsPlacementSchema,
  ecsRevisionSchema,
  resolveEcsReference
} from '../../shared/studio/ecs-identity'
import type { createEcsRegistry } from '../../shared/studio/ecs-registry'
import type { Disposable } from '../ports/disposable'

const componentEnvelope = v.pipe(v.string(), v.parseJson(), v.object({ id: v.string() }))
const rowSchema = v.strictObject({
  ...ecsRevisionSchema.entries,
  raw: v.string(),
  targets: v.array(ecsPlacementSchema.entries.target)
})
type Row = v.InferOutput<typeof rowSchema>
type Registry = ReturnType<typeof createEcsRegistry>
type Identity = Row['object']
type Snapshot = { revision: number; rows: Row[] }
type Change = { revision: number; upsert: Row[]; remove: Identity[] }

// Interne Fachadapter je Komponente und Aufrufer. Eine Änderung ersetzt den ganzen
// Beitrag zum Objekt. Ein Lesen deckt mindestens alle zuvor gemeldeten Stände ab.
export interface ProjectionSource {
  component: string
  canRead(environment: AbsolutePath): boolean
  subscribe(environment: AbsolutePath, notify: (change: Change) => void): Disposable
  read(environment: AbsolutePath): Promise<Snapshot>
}

function key({ environment, type, id }: Identity) {
  return JSON.stringify([environment, type, id])
}

function track(environment: AbsolutePath, source: ProjectionSource) {
  const rows = new Map<string, Row>()
  let revision = -1
  let announced = 0
  let subscription: Disposable | undefined
  let reading: Promise<void> | undefined
  let generation = 0
  function reset() {
    generation++
    const previous = subscription
    subscription = undefined
    reading = undefined
    rows.clear()
    revision = -1
    announced = 0
    previous?.dispose()
  }

  function put(batch: Row[]) {
    for (const item of batch) {
      if (v.is(ecsObjectSchema, item.object)) rows.delete(key(item.object))
      const parsed = v.safeParse(rowSchema, item)
      if (parsed.success && parsed.output.object.environment === environment)
        rows.set(key(parsed.output.object), parsed.output)
    }
  }
  function update(change: Change) {
    if (!Number.isSafeInteger(change.revision) || change.revision <= announced) return
    announced = change.revision
    if (revision < 0 || announced !== revision + 1) return
    for (const object of change.remove) rows.delete(key(object))
    put(change.upsert)
    revision = announced
  }

  async function rebuild(epoch: number) {
    while (epoch === generation) {
      const minimum = announced
      const snapshot = await source.read(environment)
      if (epoch !== generation) return
      if (!source.canRead(environment)) {
        reset()
        return
      }
      if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < minimum) return
      if (snapshot.revision < announced) continue
      rows.clear()
      put(snapshot.rows)
      announced = snapshot.revision
      revision = snapshot.revision
      return
    }
  }

  return {
    reset,
    sync() {
      if (!source.canRead(environment)) {
        reset()
        return
      }
      const epoch = generation
      subscription ??= source.subscribe(environment, (change) => {
        if (epoch !== generation) return
        if (!source.canRead(environment)) {
          reset()
          return
        }
        update(change)
      })
      if (revision === announced) return
      reading ??= rebuild(epoch).finally(() => {
        if (epoch === generation) reading = undefined
      })
      return reading
    },
    visible() {
      if (!source.canRead(environment)) {
        reset()
        return []
      }
      return revision === announced ? [...rows.values()].map((row) => ({ row, id: source.component })) : []
    }
  }
}

interface Entity {
  object: Identity
  revision: number
  components: { id: string; values: Record<string, string | boolean | number> }[]
  targets: Row['targets']
}

function entities(registry: Registry, visible: { row: Row; id: string }[]) {
  const result = new Map<string, Entity>()
  for (const { row, id } of visible) {
    if (registry.find(id)?.kind !== 'component') continue
    const envelope = v.safeParse(componentEnvelope, row.raw)
    if (!envelope.success || envelope.output.id !== id) continue
    const data = registry.read(row.raw)
    if ('reason' in data) continue
    const { object, revision } = row
    const identity = key(object)
    let entity = result.get(identity)
    // Keine Eigenschaften einer älteren Fassung in die aktuelle übernehmen.
    if (!entity || entity.revision < revision) {
      entity = { object, revision, components: [], targets: [] }
      result.set(identity, entity)
    }
    if (entity.revision === revision) {
      entity.components.push({ id, values: data.values })
      entity.targets.push(...row.targets)
    }
  }
  return [...result].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, entry]) => entry)
}

// Die Umgebung besitzt die Sicht als Disposable. Erst alle sichtbaren Beiträge
// sammeln, dann Kanten innerhalb dieses Bestands auflösen. Zyklen bleiben flach.
export function createEcsProjection(environment: AbsolutePath, registry: Registry, sources: ProjectionSource[]) {
  const tracks = [...sources]
    .sort((a, b) => a.component.localeCompare(b.component))
    .map((source) => track(environment, source))
  let closed = false
  return {
    async query(required: string[] = []) {
      if (closed) return []
      await Promise.all(tracks.map((item) => item.sync()))
      if (closed) return []
      const current = entities(
        registry,
        tracks.flatMap((item) => item.visible())
      )
      const available = current.map(({ object, revision }) => ({ object, current: revision, revisions: [revision] }))
      return structuredClone(
        current
          .filter((entry) => required.every((id) => entry.components.some((component) => component.id === id)))
          .map((entry) => ({
            ...entry,
            targets: entry.targets.flatMap((target) => {
              const resolved = resolveEcsReference(environment, target, available)
              return 'reason' in resolved ? [] : [resolved]
            })
          }))
      )
    },
    dispose() {
      closed = true
      for (const item of tracks) item.reset()
    }
  }
}
