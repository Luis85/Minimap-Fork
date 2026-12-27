/**
 * Die eigenen MCP-Server von Ollama in der Einstellungsschicht (app-rahmen/133, E88, E134): In der Liste steht je
 * Umgebungsvariable der Verweis in den Schlüsselbund. Hier ziehen die alten Listen mit ihrem Klartext um, hier kommen neue
 * Werte aus dem Formular in den Schlüsselbund, und hier öffnet der Kern sie kurz vor dem Start eines Servers.
 *
 * Die Listen für alle Ordner und die je Ordner sind zwei Schritte des Umzugs (`STEPS`), jeder für sich: Entweder liegt
 * alles davon in der Schicht oder alles weiter in `settings.json`, nie eine Hälfte. Ohne Schlüsselbund bleibt eine Liste
 * mit Klartext dort und gilt wie bisher; `standing` nennt dem Fenster den Grund. Neuer Klartext kommt nicht mehr dazu.
 * Nach dem Umzug verschwindet der Klartext aus `settings.json` und den Kopien davon; weicht er vom abgelegten Wert ab,
 * bleibt er liegen (`plaintext-left`).
 *
 * Nach außen gehen nur Verweise, auch für Klartext an der alten Stelle: Dafür gibt es Verweise, die nur dieser Lauf kennt.
 */
import { randomUUID } from 'node:crypto'
import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import { sameJson } from '../../shared/interactions/canonical-json'
import {
  envOf,
  isSecretRef,
  mapEnv,
  mcpServerList,
  plainMcpServerList,
  type McpServer,
  type McpServerInput,
  type StoredMcpServer
} from '../../shared/local-agent/mcp-servers'
import { folderKey, type PathPlatform } from '../../shared/path-containment'
import type { SettingReading } from '../../shared/setting-definitions/read'
import type { SecretMoveResult, SecretRef } from '../../shared/setting-definitions/secret'
import { asObject, isRecord } from '../../shared/util/as-object'
import { createSerially } from '../../shared/util/serially'
import { createStateSource } from '../page/state-source'
import type { Logger } from '../ports/logger'
import { maySetRights, type ServersRefusal, type SettingCaller, type SettingsSource } from '../ports/settings-store'
import { withoutSecrets, type CoreSettingsLayer } from './moves'
import { ALL, FOLDERS, listAt, placeOf, plaintextsIn, withoutPlaintexts } from './plaintext-servers'
import type { SecretBox } from './secret-move'

type Content = Readonly<Record<string, unknown>>
type Target = 'app' | 'folders'
type Stored = readonly StoredMcpServer[]
const TARGETS = ['app', 'folders'] as const

/** Die Fassungen in der Folge der Schritte aus `MOVES`; ausgeliefert sind sie so fest wie jene. */
const STEPS = { app: 4, folders: 5 } as const
/** Jeder Schritt, vor dem eine Kopie von `settings.json` entstand: Auch darin darf kein Klartext bleiben. */
const COPIES = [1, 2, 3, 4, 5]

const KEY = { app: 'core.ollamaMcpServers', folders: 'core.ollamaFolderMcpServers' } as const

/** Die Listen eines Ziels; `null` steht für alle Ordner. Unlesbares fehlt in `lists` und steht in `unreadable`. */
export interface ServerLists {
  readonly lists: ReadonlyMap<AbsolutePath | null, Stored>
  /** `all`: Kein Ordner lässt sich lesen. */
  readonly unreadable: readonly (AbsolutePath | null)[] | 'all'
}

/** Eine Änderung aus dem Formular: die ganze Liste eines Orts. */
interface ServerListChange {
  readonly folder?: AbsolutePath | undefined
  readonly servers: readonly McpServerInput[]
}

interface Parts {
  layer: Pick<CoreSettingsLayer, 'hasMoved' | 'move' | 'withhold' | 'isWithheld' | 'reading' | 'ownReadings' | 'setNow'>
  source: SettingsSource
  secrets: SecretBox
  log: Pick<Logger, 'error'>
  paths: PathPlatform
}

const targetOf = (folder: AbsolutePath | null): Target => (folder === null ? 'app' : 'folders')

/** Eine Liste, wie sie bis app-rahmen/133 aussah; passt etwas nicht ganz, keine: Es könnte gerade etwas verbieten. */
function plainList(raw: unknown): McpServer[] | undefined {
  const read = v.safeParse(plainMcpServerList, raw)
  return read.success && sameJson(read.output, raw) ? read.output : undefined
}

/** Was die Schicht für eine Liste hält. Eine Verbindung, zu der die Felder nicht passen, macht sie ungültig. */
function storedList({ value, invalid }: SettingReading): Stored | undefined {
  const read = v.safeParse(mcpServerList, value)
  return !invalid && read.success ? read.output : undefined
}

const refsOf = ({ lists }: ServerLists): SecretRef[] =>
  [...lists.values()].flat().flatMap((one) => Object.values(envOf(one)))

/** Klartext, der an der alten Stelle bleibt, solange er nicht umzieht, mit einem Verweis nur für diesen Lauf. */
function createOldValues() {
  const byPlace = new Map<string, SecretRef>()
  const values = new Map<string, { value: string; place: string }>()
  /** Womit ein solcher Verweis nach dem Umzug weitergeht: Ein offenes Formular schickt ihn vielleicht noch. */
  const moved = new Map<string, SecretRef>()
  return {
    refTo(place: string, value: string): SecretRef {
      const id = JSON.stringify([place, value])
      const ref = byPlace.get(id) ?? { secret: randomUUID() }
      byPlace.set(id, ref)
      values.set(ref.secret, { value, place })
      return ref
    },
    valueOf: ({ secret }: SecretRef) => values.get(secret)?.value,
    follow: (ref: SecretRef) => moved.get(ref.secret) ?? ref,
    settle(refs: Readonly<Record<string, SecretRef>>): void {
      for (const [id, { place }] of values) {
        const ref = refs[place]
        if (ref) moved.set(id, ref)
        if (ref) values.delete(id)
      }
    }
  }
}

export function createServerLists({ layer, source, secrets, log, paths }: Parts) {
  const serially = createSerially()
  const old = createOldValues()
  const changes = createStateSource<[]>()
  let result: SecretMoveResult = { moved: true }
  const idOf = (folder: string) => folderKey(folder, paths)
  const at = (folder: string | null, server: string, variable: string) =>
    placeOf(folder === null ? null : idOf(folder), server, variable)

  /** Der alte Inhalt, wenn die Listen von `target` noch dort liegen. */
  function pendingAt(target: Target): Content | undefined {
    if (layer.hasMoved(STEPS[target], target)) return undefined
    const stored = source.stored()
    if ('reason' in stored || !stored.values) return undefined
    return stored.values[target === 'app' ? ALL : FOLDERS] === undefined ? undefined : stored.values
  }

  const placesIn = (content: Content, target: Target): (AbsolutePath | null)[] =>
    target === 'app' ? [null] : (Object.keys(asObject(content[FOLDERS])) as AbsolutePath[])

  /** Die alten Listen eines Ziels, im Klartext; `undefined` für eine, die nicht passt. */
  const plainLists = (content: Content, target: Target) =>
    placesIn(content, target).map((folder) => [folder, plainList(listAt(content, folder))] as const)

  function oldLists(content: Content, target: Target): ServerLists {
    const lists = new Map<AbsolutePath | null, Stored>()
    const unreadable: (AbsolutePath | null)[] = []
    for (const [folder, list] of plainLists(content, target)) {
      if (!list) unreadable.push(folder)
      else
        lists.set(
          folder,
          list.map((one) => mapEnv(one, (value, name) => old.refTo(at(folder, one.name, name), value)))
        )
    }
    const isBroken = target === 'folders' && !isRecord(content[FOLDERS])
    return { lists, unreadable: isBroken ? 'all' : unreadable }
  }

  function layerLists(target: Target): ServerLists {
    const readings = target === 'app' ? undefined : layer.ownReadings(KEY.folders)
    if (readings && 'reason' in readings) return { lists: new Map(), unreadable: 'all' }
    const all = readings ?? new Map([[null, layer.reading(KEY.app) as SettingReading]])
    const read = [...all].map(([folder, reading]) => [folder as AbsolutePath | null, storedList(reading)] as const)
    const lists = new Map(read.flatMap(([folder, list]) => (list ? [[folder, list] as const] : [])))
    const unreadable = read.flatMap(([folder, list]) => (list ? [] : [folder]))
    return { lists, unreadable: readings && layer.isWithheld(KEY.folders) ? 'all' : unreadable }
  }

  /** Was gerade gilt, je Ort, immer frisch: Eine strengere Wahl gilt ab dem nächsten Lauf. */
  function listsOf(target: Target): ServerLists {
    const content = pendingAt(target)
    return content ? oldLists(content, target) : layerLists(target)
  }

  const knownRefs = () => new Map(TARGETS.flatMap((one) => refsOf(listsOf(one))).map((ref) => [ref.secret, ref])) // prettier-ignore

  const tell = () => changes.emit()

  /** Schreibt die alten Listen mit den Verweisen in die Schicht. Eine unlesbare kommt als `null` und bleibt unlesbar. */
  function moveLists(target: Target, content: Content, refs: Readonly<Record<string, SecretRef>>) {
    const lists = plainLists(content, target).map(([folder, list]) => {
      const next = list?.map((one) => mapEnv(one, (_value, name) => refs[at(folder, one.name, name)] as SecretRef))
      return [folder, next ?? null] as const
    })
    const version = STEPS[target]
    const values = (one: unknown) => ({ [KEY[target]]: one })
    const step =
      target === 'app'
        ? { version, values: values(lists[0]?.[1]) }
        : { version, folders: new Map(lists.map(([folder, list]) => [folder as AbsolutePath, values(list)])) }
    // Die Kopie ohne jeden Klartext: Der alte Wert selbst ist die Sicherung, bis alles abgelegt ist.
    const backUp = () => source.backUp(version, withoutSecrets)
    return layer.move(step, backUp, { carry: false })
  }

  /** Der Klartext der Listen, die umziehen; der einer unlesbaren bleibt, wo er ist. */
  function plaintextsOf(content: Content, target: Target): Record<string, string> {
    return Object.fromEntries(
      plainLists(content, target).flatMap(([folder, list]) =>
        (list ?? []).flatMap((one) =>
          Object.entries(envOf(one)).map(([name, value]) => [at(folder, one.name, name), value])
        )
      )
    )
  }

  async function moveSecrets(target: Target): Promise<SecretMoveResult> {
    const content = pendingAt(target)
    if (!content) return { moved: true }
    const values = plaintextsOf(content, target)
    // Klartext nur in einer unlesbaren Liste: Die Listen ziehen um, er bleibt liegen, und `clean` sagt es.
    if (Object.keys(values).length === 0) moveLists(target, content, {})
    const moved = await secrets.move({
      values,
      adopted: () => undefined,
      adopt(refs) {
        // Seit dem Lesen kann das Formular etwas geändert haben: Dann passen die Verweise nicht zu den Listen.
        const now = pendingAt(target)
        if (!now || !sameJson(plaintextsOf(now, target), values)) return { reason: 'changed' }
        const refused = moveLists(target, now, refs)
        if (refused) return refused
        // Stand dort schon etwas, blieb es stehen (E325), und die Verweise fehlen: Dann darf der Klartext nicht weg.
        const adopted = new Set(refsOf(layerLists(target)).map(({ secret }) => secret))
        if (Object.values(refs).some(({ secret }) => !adopted.has(secret))) return { reason: 'changed' }
        old.settle(refs)
        return undefined
      },
      clear: () =>
        source.rewrite(COPIES, (one) => withoutPlaintexts(one, idOf, (place, value) => values[place] === value))
    })
    return 'reason' in moved && layer.hasMoved(STEPS[target], target) ? { moved: true } : moved
  }

  /** Die Werte aus dem Schlüsselbund, die gerade gelten, nach ihrem Ort. */
  async function heldValues(): Promise<ReadonlyMap<string, string>> {
    const variables = TARGETS.flatMap((target) =>
      [...listsOf(target).lists].flatMap(([folder, list]) =>
        list.flatMap((one) =>
          Object.entries(envOf(one)).map(([name, ref]) => [at(folder, one.name, name), ref] as const)
        )
      )
    )
    const held = new Map<string, string>()
    for (const [place, ref] of variables) {
      const read = await secrets.open(ref)
      if ('value' in read) held.set(place, read.value)
    }
    return held
  }

  /** Welcher Klartext nach dem Umzug noch dasteht: Gleicher geht, abweichender bleibt. */
  async function clean(): Promise<SecretMoveResult> {
    const left = () => source.contents(COPIES).flatMap((content) => plaintextsIn(content, idOf))
    if (TARGETS.some((target) => pendingAt(target)) || left().length === 0) return { moved: true }
    const held = await heldValues()
    const isHeld = (place: string, value: string) => held.get(place) === value
    const failed = source.rewrite(COPIES, (one) => withoutPlaintexts(one, idOf, isHeld))
    return failed || left().length > 0 ? { reason: 'plaintext-left' } : { moved: true }
  }

  async function run(): Promise<void> {
    const results = [await moveSecrets('app'), await moveSecrets('folders'), await clean()]
    result = results.find((one) => 'reason' in one) ?? { moved: true }
  }

  /** Ohne Klartext gibt es nichts zu warten: Der Schritt läuft gleich beim Start. */
  function begin(): void {
    for (const target of TARGETS) {
      if (layer.hasMoved(STEPS[target], target)) continue
      const stored = source.stored()
      const has = 'values' in stored && stored.values?.[target === 'app' ? ALL : FOLDERS] !== undefined
      if ('reason' in stored || (stored.replaced && !has)) layer.withhold([KEY[target]])
      else if (stored.values && plaintextsIn(stored.values, idOf).length === 0) beginAt(target, stored.values)
    }
  }

  /** Auch ohne alte Liste gilt der Schritt danach als gelaufen: Was eine ältere App später einträgt, kommt nicht herüber. */
  function beginAt(target: Target, content: Content): void {
    const list = content[target === 'app' ? ALL : FOLDERS]
    if (list !== undefined) moveLists(target, content, {})
    else if (target === 'app') layer.move({ version: STEPS.app, values: {} }, () => undefined)
    else layer.move({ version: STEPS.folders, folders: new Map() }, () => undefined)
    if (target === 'folders' && list !== undefined && !isRecord(list)) layer.withhold([KEY.folders])
  }

  /** Die Verweise aus dem Formular müssen aus einer der Listen stammen: Kein Fenster holt sich ein anderes Geheimnis. */
  function hasOnlyKnownRefs(servers: readonly McpServerInput[]): boolean {
    const known = knownRefs()
    return servers.every((one) =>
      Object.values(envOf<string | SecretRef>(one)).every(
        (value) => !isSecretRef(value) || known.has(old.follow(value).secret)
      )
    )
  }

  const hasTwice = (servers: readonly McpServerInput[]) =>
    new Set(servers.map(({ name }) => name)).size < servers.length

  /** Schreibt eine Liste dorthin, wo ihre Nachbarn liegen; an der alten Stelle nur mit Klartext, der dort schon stand. */
  function write(folder: AbsolutePath | null, list: Stored, caller: SettingCaller): { reason: string } | undefined {
    const target = targetOf(folder)
    const content = pendingAt(target)
    if (!content) {
      const answer = layer.setNow(KEY[target], list, { caller, ...(folder !== null && { folder }) })
      return 'reason' in answer ? answer : undefined
    }
    const values = list.flatMap((one) => Object.values(envOf(one))).map(old.valueOf)
    if (values.includes(undefined)) return { reason: 'failed' }
    const plain = list.map((one) => mapEnv(one, (ref: SecretRef) => old.valueOf(ref) as string))
    return folder === null
      ? source.put(ALL, plain)
      : source.put(FOLDERS, { ...asObject(content[FOLDERS]), [folder]: plain })
  }

  async function save(
    changes: readonly ServerListChange[],
    caller: SettingCaller
  ): Promise<{ ok: true } | { reason: ServersRefusal }> {
    // prettier-ignore
    if (!maySetRights(caller, false)) return { reason: 'not-allowed' }
    if (changes.some(({ servers }) => hasTwice(servers) || !hasOnlyKnownRefs(servers))) return { reason: 'invalid' }
    const fresh = changes.flatMap(({ servers }, change) =>
      servers.flatMap((one, index) =>
        Object.entries(envOf<string | SecretRef>(one)).flatMap(([name, value]) =>
          isSecretRef(value) ? [] : [[JSON.stringify([change, index, name]), value] as const]
        )
      )
    )
    const put = await secrets.put(Object.fromEntries(fresh))
    if ('reason' in put) return put
    // Gibt es jetzt einen Schlüsselbund, zieht erst der alte Klartext um; sonst bliebe die Liste halb und halb.
    if (fresh.length > 0) await run()
    const before = [...knownRefs().values()]
    const failed = changes
      .map(({ folder, servers }, change) => {
        const list = servers.map((one, index) =>
          mapEnv<string | SecretRef, SecretRef>(one, (value, name) =>
            isSecretRef(value) ? old.follow(value) : (put.refs[JSON.stringify([change, index, name])] as SecretRef)
          )
        )
        return write(folder ?? null, list, caller)
      })
      .find((one) => one !== undefined)
    const after = knownRefs()
    const unused = [...before, ...Object.values(put.refs)].filter((ref) => !after.has(ref.secret) && old.valueOf(ref) === undefined) // prettier-ignore
    secrets.drop(...unused)
    tell()
    if (!failed) return { ok: true }
    log.error('settings.servers', failed.reason)
    return { reason: 'failed' }
  }

  /** Der Server mit seinen Variablen im Klartext; `undefined`, wenn sich eine nicht öffnen lässt: Ohne sie startet er nicht. */
  async function open(server: StoredMcpServer): Promise<McpServer | undefined> {
    const values: Record<string, string> = {}
    for (const [name, ref] of Object.entries(envOf(server))) {
      const kept = old.valueOf(ref)
      const read = kept === undefined ? await secrets.open(old.follow(ref)) : { value: kept }
      if ('reason' in read) {
        log.error('settings.server-secret', read.reason)
        return undefined
      }
      values[name] = read.value
    }
    return mapEnv(server, (_ref: SecretRef, name) => values[name] as string)
  }

  begin()

  return {
    listsOf,
    /** Bringt Klartext in den Schlüsselbund und räumt auf, was davon stehen blieb. Erst rufen, wenn die Hülle bereit ist. */
    bringSecrets: () => serially('servers', () => run().then(tell)),
    /** Setzt Listen aus dem Formular, nur für den Besitzer. Neue Werte gehen zuerst in den Schlüsselbund. */
    save: (changes: readonly ServerListChange[], caller: SettingCaller) =>
      serially('servers', () => save(changes, caller)),
    open,
    standing: () => result,
    /** Hört, wenn sich Listen oder Zustand geändert haben können. */
    onChange: (listener: () => void) => changes.on(listener)
  }
}
export type OllamaServerLists = ReturnType<typeof createServerLists>
