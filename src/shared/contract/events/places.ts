/**
 * Welche Orte ein Ereignis nennt (agenten-zugriff/65): die Umgebung und Pfade darin. Gelesen aus dem Schema seiner
 * Nutzlast im Katalog, nicht aus einer Liste von Namen: Ein Text ist, was seine Marke sagt. Eine Marke, die hier nicht
 * steht, ist `unclear`; ein solches Ereignis bekommt nur der Besitzer, bis jemand sie einordnet
 * (`tests/unit/shared/contract/events/places.test.ts` ist dann rot).
 */
import * as v from 'valibot'
import { isRecord } from '../../util/as-object'
import { isExtEventName } from './extension'
import { coreEventEntry, eventOwner, type CoreEvent, type CoreEventName } from './index'

/** `folder`: ein voller Pfad; `entry`: ein Pfad in der Umgebung des Ereignisses; `word`: eine Kennung ohne Pfad. */
type Role = 'folder' | 'entry' | 'word'

const ROLES: Readonly<Record<string, Role>> = {
  AbsolutePath: 'folder',
  EntryPath: 'entry',
  AgentId: 'word',
  AppStand: 'word',
  BranchName: 'word',
  // Der Name einer Arbeitskopie unter `.git/worktrees/`, nie ihr Ordner.
  CheckoutId: 'word',
  ClientId: 'word',
  ColumnId: 'word',
  CommitCount: 'word',
  CommitHash: 'word',
  EpicId: 'word',
  ExtensionId: 'word',
  FeatureId: 'word',
  InboxMessageId: 'word',
  InterceptorId: 'word',
  LabelName: 'word',
  NativeProviderId: 'word',
  PullRequestNumber: 'word',
  RejectReason: 'word',
  RoutineId: 'word',
  RoutineRunId: 'word',
  RunId: 'word',
  SessionId: 'word',
  SettingKey: 'word',
  TerminalId: 'word',
  WorkContextId: 'word',
  WorkflowId: 'word',
  WorkflowTaskId: 'word'
}

interface Inspectable {
  readonly type: string
  readonly entries?: Readonly<Record<string, Inspectable>>
  readonly wrapped?: Inspectable
  readonly options?: readonly Inspectable[]
  readonly pipe?: readonly { readonly type: string; readonly name?: string }[]
}

interface EventPlaces {
  /** Volle Pfade: die Umgebung des Ereignisses und jeder weitere. */
  readonly folders: readonly string[]
  /** Pfade in der Umgebung; `''` ist sie selbst. */
  readonly entries: readonly string[]
}

type Found = { readonly role: Role | 'unclear'; readonly value: unknown }

/** Die Teile eines zusammengesetzten Schemas mit ihrem Wert; `undefined` für ein einzelnes Feld. */
function partsOf(
  { type, wrapped, options, entries }: Inspectable,
  value: unknown
): [Inspectable, unknown][] | undefined {
  if (type === 'optional') return wrapped && [[wrapped, value]]
  if (type === 'variant')
    return options
      ?.filter((option) => v.is(option as unknown as v.GenericSchema, value))
      .map((option) => [option, value])
  return entries && isRecord(value) ? Object.entries(entries).map(([field, part]) => [part, value[field]]) : undefined
}

function roleOf({ type, pipe }: Inspectable): Found['role'] {
  if (type === 'picklist' || type === 'literal') return 'word'
  const brand = type === 'string' ? pipe?.findLast((action) => action.type === 'brand')?.name : undefined
  return (brand === undefined ? undefined : ROLES[brand]) ?? 'unclear'
}

function found(schema: Inspectable, value: unknown): Found[] {
  if (value === undefined) return []
  const parts = partsOf(schema, value)
  return parts ? parts.flatMap(([part, inner]) => found(part, inner)) : [{ role: roleOf(schema), value }]
}

/**
 * Die Orte von `event`, oder `unclear`: Ein Feld lässt sich nicht einordnen, oder der Name steht nicht im Katalog. Von
 * einem eigenen Ereignis `ext.<id>.*` zählt nur seine Herkunft; seine Wörter wählt die Erweiterung, die es sendet.
 */
export function placesOf({ name, payload, origin }: CoreEvent): EventPlaces | 'unclear' {
  if (isExtEventName(name)) return { folders: origin?.environment ? [origin.environment] : [], entries: [] }
  if (eventOwner(name) === undefined) return 'unclear'
  const schema = coreEventEntry(name as CoreEventName).payload as unknown as Inspectable
  const all = found(schema, payload)
  if (all.some(({ role, value }) => role === 'unclear' || typeof value !== 'string')) return 'unclear'
  const valuesOf = (wanted: Role) => all.flatMap(({ role, value }) => (role === wanted ? [String(value)] : []))
  const [folders, entries] = [valuesOf('folder'), valuesOf('entry')]
  // Ein Pfad ohne Umgebung liegt nirgends.
  return entries.length && !folders.length ? 'unclear' : { folders, entries }
}
