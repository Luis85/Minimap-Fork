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
 * Lässt sich die neue Ablage nicht lesen oder ersetzt sie eine kaputte, weiß niemand, ob der Schritt lief. Dann gilt sie
 * streng, nie die alte Liste: Sie könnte Server nennen, die der Nutzer seither entfernt hat (E133). Was an der alten
 * Stelle liegt und wann sie gilt, weiß `./old-server-lists.ts`.
 *
 * Das Formular schickt immer die ganze Liste, wie das Fenster sie sieht. Ein Server, den es nicht zu sehen bekam, etwa
 * weil die Datei gesperrt war, bleibt darum beim Speichern stehen (`shown`).
 *
 * Nach außen gehen nur Verweise, auch für Klartext an der alten Stelle: Dafür gibt es Verweise, die nur dieser Lauf kennt.
 */
import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import { sameJson } from '../../shared/interactions/canonical-json'
import {
  envOf,
  isSecretRef,
  mapEnv,
  mcpServerList,
  type McpServer,
  type McpServerInput,
  type StoredMcpServer
} from '../../shared/local-agent/mcp-servers'
import { folderKey, type PathPlatform } from '../../shared/path-containment'
import type { SettingReading } from '../../shared/setting-definitions/read'
import type { SecretFailure, SecretMoveResult, SecretRef } from '../../shared/setting-definitions/secret'
import { asObject, isRecord } from '../../shared/util/as-object'
import { createSerially } from '../../shared/util/serially'
import { createStateSource } from '../page/state-source'
import type { Logger } from '../ports/logger'
import { maySetRights, type ServersRefusal, type SettingCaller, type SettingsSource } from '../ports/settings-store'
import { withoutSecrets, type CoreSettingsLayer } from './moves'
import { createOldValues } from './old-server-values'
import { createOldServerLists, KEY, STEPS, type Target } from './old-server-lists'
import { ALL, FOLDERS, placeOf, plaintextsIn, withoutPlaintexts } from './plaintext-servers'
import type { SecretBox } from './secret-move'

type Content = Readonly<Record<string, unknown>>
type Stored = readonly StoredMcpServer[]
const TARGETS = ['app', 'folders'] as const

/** Jeder Schritt, vor dem eine Kopie von `settings.json` entstand: Auch darin darf kein Klartext bleiben. */
const COPIES = [1, 2, 3, 4, 5]

/** Die Listen eines Ziels; `null` steht für alle Ordner. Unlesbares fehlt in `lists` und steht in `unreadable`. */
export interface ServerLists {
  readonly lists: ReadonlyMap<AbsolutePath | null, Stored>
  /** `all`: Kein Ordner lässt sich lesen. */
  readonly unreadable: readonly (AbsolutePath | null)[] | 'all'
  /** Auch ein Ordner, der hier nirgends steht, zählt als unlesbar (`hasGaps`). */
  readonly gaps: boolean
}

/** Eine Änderung aus dem Formular: die ganze Liste eines Orts. */
interface ServerListChange {
  readonly folder?: AbsolutePath | undefined
  readonly servers: readonly McpServerInput[]
  /** Die Namen der Server, die das Fenster an diesem Ort zeigte; ohne Angabe alle. */
  readonly shown?: ReadonlySet<string> | undefined
}

/** Dieselbe Liste, fertig zum Schreiben: Jeder Wert ist ein Verweis. */
interface ReadyList {
  readonly folder: AbsolutePath | null
  readonly list: Stored
}

interface Parts {
  layer: Pick<
    CoreSettingsLayer,
    | 'hasMoved'
    | 'stateOf'
    | 'move'
    | 'withhold'
    | 'hasGaps'
    | 'hasOwn'
    | 'isBusy'
    | 'reading'
    | 'ownReadings'
    | 'setNow'
  >
  source: SettingsSource
  secrets: SecretBox
  log: Pick<Logger, 'error'>
  paths: PathPlatform
}

const targetOf = (folder: AbsolutePath | null): Target => (folder === null ? 'app' : 'folders')

/** Was die Schicht für eine Liste hält. Eine Verbindung, zu der die Felder nicht passen, macht sie ungültig. */
function storedList({ value, invalid }: SettingReading): Stored | undefined {
  const read = v.safeParse(mcpServerList, value)
  return !invalid && read.success ? read.output : undefined
}

const refsOf = ({ lists }: ServerLists): SecretRef[] =>
  [...lists.values()].flat().flatMap((one) => Object.values(envOf(one)))

const nameOf = (change: number, index: number, variable: string) => JSON.stringify([change, index, variable])

/** Die Werte der Variablen, zu denen `textOf` einen Text gibt, unter ihrem Namen (`nameOf`). */
const valuesIn = (
  changes: readonly ServerListChange[],
  textOf: (value: string | SecretRef, folder: AbsolutePath | null) => string | undefined
): Record<string, string> =>
  Object.fromEntries(
    changes.flatMap(({ folder, servers }, change) =>
      servers.flatMap((one, index) =>
        Object.entries(envOf<string | SecretRef>(one)).flatMap(([name, value]) => {
          const text = textOf(value, folder ?? null)
          return text === undefined ? [] : [[nameOf(change, index, name), text] as const]
        })
      )
    )
  )

export function createServerLists({ layer, source, secrets, log, paths }: Parts) {
  const serially = createSerially()
  const old = createOldValues()
  const oldPlace = createOldServerLists({ layer, source, paths })
  const pendingAt = oldPlace.at
  const plainLists = oldPlace.lists
  const changes = createStateSource<[]>()
  /** Verweise aus den Listen, die vielleicht keine mehr nennt (`tidy`). */
  const spare = new Map<string, SecretRef>()
  let result: SecretMoveResult = { moved: true }
  const idOf = (folder: string) => folderKey(folder, paths)
  const at = (folder: string | null, server: string, variable: string) =>
    placeOf(folder === null ? null : idOf(folder), server, variable)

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
    return { lists, unreadable: isBroken ? 'all' : unreadable, gaps: false }
  }

  /** Ordner, zu denen es einmal eine Liste gab und die in der neuen Ablage fehlen. Die alte Datei nennt sie noch. */
  function lostFolders(known: readonly (AbsolutePath | null)[]): AbsolutePath[] {
    const ids = new Set(known.map((folder) => folder && idOf(folder)))
    const stored = source.stored()
    if ('reason' in stored) return []
    return (Object.keys(asObject(stored.values?.[FOLDERS])) as AbsolutePath[]).filter(
      (folder) => !ids.has(idOf(folder))
    )
  }

  function layerLists(target: Target): ServerLists {
    const readings = target === 'app' ? undefined : layer.ownReadings(KEY.folders)
    if (readings && 'reason' in readings) return { lists: new Map(), unreadable: 'all', gaps: true }
    const all = readings ?? new Map([[null, layer.reading(KEY.app) as SettingReading]])
    const read = [...all].map(([folder, reading]) => [folder as AbsolutePath | null, storedList(reading)] as const)
    const lists = new Map(read.flatMap(([folder, list]) => (list ? [[folder, list] as const] : [])))
    const unreadable = read.flatMap(([folder, list]) => (list ? [] : [folder]))
    const gaps = target === 'folders' && layer.hasGaps(KEY.folders)
    return { lists, unreadable: gaps ? [...unreadable, ...lostFolders([...all.keys()])] : unreadable, gaps }
  }

  /** Was in der Schicht steht, obwohl der Schritt noch aussteht: eine neue Wahl, und sie gilt vor der alten Liste. */
  function chosenLists(): ServerLists {
    const { lists, unreadable } = layerLists('folders')
    const isOwn = (folder: AbsolutePath | null) => folder !== null && layer.hasOwn(KEY.folders, folder)
    return {
      lists: new Map([...lists].filter(([folder]) => isOwn(folder))),
      unreadable: unreadable === 'all' ? [] : unreadable.filter(isOwn),
      gaps: false
    }
  }

  function pendingLists(content: Content, target: Target): ServerLists {
    const before = oldLists(content, target)
    if (target === 'app' || before.unreadable === 'all') return before
    const { lists, unreadable } = chosenLists()
    return {
      lists: new Map([...before.lists, ...lists]),
      unreadable: [...before.unreadable, ...(unreadable as readonly AbsolutePath[])],
      gaps: false
    }
  }

  /** Was gerade gilt, je Ort, immer frisch: Eine strengere Wahl gilt ab dem nächsten Lauf. */
  function listsOf(target: Target): ServerLists {
    if (oldPlace.isUnread(target))
      return { lists: new Map(), unreadable: target === 'app' ? [null] : 'all', gaps: true }
    const content = pendingAt(target)
    return content ? pendingLists(content, target) : layerLists(target)
  }

  /** Die Liste eines Orts, gleich in welcher Schreibweise; `undefined` ohne eine lesbare. */
  const listAt = (folder: AbsolutePath | null): Stored | undefined =>
    [...listsOf(targetOf(folder)).lists].find(([at]) => (at && idOf(at)) === (folder && idOf(folder)))?.[1]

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
    if (oldPlace.isUnread(target)) return { reason: 'failed' }
    const content = pendingAt(target)
    if (!content) return { moved: true }
    const values = plaintextsOf(content, target)
    let isProven = true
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
        // Geschrieben, aber gerade nicht nachzulesen: Die Werte bleiben im Schlüsselbund und der Klartext noch liegen.
        isProven = !layer.isBusy(target)
        if (!isProven) return undefined
        // Stand dort schon etwas, blieb es stehen (E325), und die Verweise fehlen. Nur deren Werte gehen zurück; ihren
        // Klartext lässt `clean` liegen.
        const adopted = new Set(refsOf(layerLists(target)).map(({ secret }) => secret))
        const isAdopted = ([, { secret }]: [string, SecretRef]) => adopted.has(secret)
        const all = Object.entries(refs)
        old.settle(Object.fromEntries(all.filter(isAdopted)))
        const left = all.filter((one) => !isAdopted(one)).map(([place]) => place)
        return left.length > 0 ? { left } : undefined
      },
      clear: () =>
        isProven
          ? source.rewrite(COPIES, (one) => withoutPlaintexts(one, idOf, (place, value) => values[place] === value))
          : { reason: 'io' }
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
    if (TARGETS.some(oldPlace.isUnread)) return { reason: 'failed' }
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
      if (layer.stateOf(STEPS[target], target) === 'done') continue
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
    // Auch, was ein gescheitertes Speichern übrig ließ: Der nächste Versuch aus demselben Formular nennt es wieder.
    const known = new Map([...spare, ...knownRefs()])
    return servers.every((one) =>
      Object.values(envOf<string | SecretRef>(one)).every(
        (value) => !isSecretRef(value) || known.has(old.follow(value).secret)
      )
    )
  }

  const hasTwice = (servers: readonly McpServerInput[]) =>
    new Set(servers.map(({ name }) => name)).size < servers.length

  /** Schreibt eine Liste dorthin, wo ihre Nachbarn liegen; an der alten Stelle nur mit Klartext, der dort schon stand. */
  function write({ folder, list }: ReadyList, caller: SettingCaller): { reason: string } | undefined {
    const target = targetOf(folder)
    if (oldPlace.isLocked(target)) return { reason: 'io' }
    const content = oldPlace.atPlace(folder)
    const values = list.flatMap((one) => Object.values(envOf(one))).map(old.valueOf)
    if (!content) {
      // Ein Verweis, den nur dieser Lauf kennt, führte nach dem Neustart ins Leere.
      if (values.some((value) => value !== undefined)) return { reason: 'failed' }
      const answer = layer.setNow(KEY[target], list, { caller, ...(folder !== null && { folder }) })
      return 'reason' in answer ? answer : undefined
    }
    if (values.includes(undefined)) return { reason: 'failed' }
    const plain = list.map((one) => mapEnv(one, (ref: SecretRef) => old.valueOf(ref) as string))
    return oldPlace.put(content, folder, plain)
  }

  /** Der Klartext hinter einer Angabe aus dem Formular, wenn er noch an der alten Stelle steht. */
  const oldValueOf = (value: string | SecretRef) => (isSecretRef(value) ? old.valueOf(old.follow(value)) : undefined)

  /** Klartext von der alten Stelle, der mit seinem Server in die Schicht soll: Dort steht nur, was abgelegt ist. */
  const toPutAway = (changes: readonly ServerListChange[]) =>
    valuesIn(changes, (value, folder) => (oldPlace.atPlace(folder) ? undefined : oldValueOf(value)))

  /** Soll etwas an die alte Stelle, das dort nicht schon im Klartext stand? Neuer Klartext entsteht nicht. */
  const needsNewPlaintext = (changes: readonly ServerListChange[]) =>
    changes.some(
      ({ folder, servers }) =>
        oldPlace.atPlace(folder ?? null) &&
        servers
          .flatMap((one) => Object.values(envOf<string | SecretRef>(one)))
          .some((value) => oldValueOf(value) === undefined)
    )

  /** Bringt alles in den Schlüsselbund, was die Listen brauchen. Scheitert das, ist noch keine geschrieben. */
  async function prepare(
    changes: readonly ServerListChange[]
  ): Promise<{ lists: ReadyList[]; added: SecretRef[] } | { reason: SecretFailure }> {
    const fresh = valuesIn(changes, (value) => (isSecretRef(value) ? undefined : value))
    const put = await secrets.put(fresh)
    if ('reason' in put) return put
    // Gibt es jetzt einen Schlüsselbund, zieht erst der alte Klartext um; sonst bliebe die Liste halb und halb.
    if ([fresh, toPutAway(changes)].some((one) => Object.keys(one).length > 0) || needsNewPlaintext(changes)) {
      await run()
      tell()
    }
    const taken = needsNewPlaintext(changes)
      ? { reason: 'reason' in result && result.reason === 'unavailable' ? result.reason : ('failed' as const) }
      : await secrets.put(toPutAway(changes))
    if ('reason' in taken) {
      secrets.drop(...Object.values(put.refs))
      return taken
    }
    const refs = { ...put.refs, ...taken.refs }
    const lists = changes.map(({ folder, servers }, change) => ({
      folder: folder ?? null,
      list: servers.map((one, index) =>
        mapEnv<string | SecretRef, SecretRef>(
          one,
          (value, name) => refs[nameOf(change, index, name)] ?? old.follow(value as SecretRef)
        )
      )
    }))
    return { lists, added: Object.values(refs) }
  }

  /** Nimmt die Liste ihrem Ort einen Server? Dann kommt sie zuletzt: Ein verschobener steht sonst kurz in keiner. */
  function losesServer({ folder, list }: ReadyList): boolean {
    const names = new Set(list.map(({ name }) => name))
    return (listAt(folder) ?? []).some(({ name }) => !names.has(name))
  }

  /** Eine nach der anderen, bis eine scheitert. */
  function writeAll(lists: readonly ReadyList[], caller: SettingCaller): { reason: string } | undefined {
    const [last, first] = [lists.filter(losesServer), lists.filter((one) => !losesServer(one))]
    for (const one of [...first, ...last]) {
      const failed = write(one, caller)
      if (failed) return failed
    }
    return undefined
  }

  /**
   * Entfernt, was keine Liste mehr nennt: nach einem Fehler nur das eben Abgelegte, und nichts, solange eine Liste nicht
   * lesbar ist. Der Rest wartet in `spare` auf das nächste Speichern.
   */
  function tidy(added: readonly SecretRef[], isSaved: boolean): void {
    if (TARGETS.some((target) => listsOf(target).unreadable.length > 0)) return
    const named = knownRefs()
    const unused = (isSaved ? [...spare.values()] : added).filter(
      (ref) => !named.has(ref.secret) && old.valueOf(ref) === undefined
    )
    secrets.drop(...unused)
    for (const { secret } of unused) spare.delete(secret)
  }

  /** Die Liste mit den Servern, die das Fenster nicht zeigte: Es kann sie nicht entfernt haben. */
  function withUnseen(change: ServerListChange): ServerListChange {
    const { folder, servers, shown } = change
    if (!shown) return change
    const known = new Set([...shown, ...servers.map(({ name }) => name)])
    return {
      ...change,
      servers: [...servers, ...(listAt(folder ?? null) ?? []).filter(({ name }) => !known.has(name))]
    }
  }

  /** Lässt sich eine der Dateien, in denen die Liste stehen kann, gerade nicht lesen? Dann weiß niemand, was sie ersetzt. */
  const isBlind = ({ folder }: ServerListChange): boolean => {
    const target = targetOf(folder ?? null)
    return layer.isBusy(target) || oldPlace.isLocked(target)
  }

  function refused(reason: string): { reason: 'failed' } {
    log.error('settings.servers', reason)
    return { reason: 'failed' }
  }

  async function save(
    fromForm: readonly ServerListChange[],
    caller: SettingCaller
  ): Promise<{ ok: true } | { reason: ServersRefusal }> {
    // prettier-ignore
    if (!maySetRights(caller, false)) return { reason: 'not-allowed' }
    if (fromForm.some(isBlind)) return refused('io')
    const changes = fromForm.map(withUnseen)
    if (changes.some(({ servers }) => hasTwice(servers) || !hasOnlyKnownRefs(servers))) return { reason: 'invalid' }
    const ready = await prepare(changes)
    if ('reason' in ready) return ready
    for (const ref of [...knownRefs().values(), ...ready.added]) spare.set(ref.secret, ref)
    const failed = writeAll(ready.lists, caller)
    tidy(ready.added, !failed)
    tell()
    return failed ? refused(failed.reason) : { ok: true }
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
