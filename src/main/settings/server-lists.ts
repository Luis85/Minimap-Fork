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
 * streng, nie die alte Liste: Sie könnte Server nennen, die der Nutzer seither entfernt hat (E133). Welche Listen gelten,
 * liest `./stored-server-lists.ts`; was an der alten Stelle liegt und wann sie gilt, weiß `./old-server-lists.ts`.
 *
 * Das Formular schickt je Ort eine Änderung, nie die Liste, wie das Fenster sie sieht: Ein Speichern wartet vielleicht
 * hinter dem Schlüsselbund, und bis es dran ist, hat ein anderes etwas entfernt. Angewandt wird sie auf die Liste, die
 * dann gespeichert ist, erst nach dem letzten Warten.
 *
 * Scheitert ein Verschieben auf halbem Weg, sagt die Antwort, was am neuen Ort schon steht (`written`): Das Fenster kann es
 * nicht erraten, denn dort steht vielleicht ein fremder Server, der gleich aussieht.
 *
 * Nach außen gehen nur Verweise, auch für Klartext an der alten Stelle: Dafür gibt es Verweise, die nur dieser Lauf kennt.
 */
import type { AbsolutePath } from '../../shared/brands'
import { sameJson } from '../../shared/interactions/canonical-json'
import {
  envOf,
  isSecretRef,
  mapEnv,
  MCP_SERVERS_MAX,
  type McpServer,
  type McpServerChange,
  type StoredMcpServer
} from '../../shared/local-agent/mcp-servers'
import { folderKey, type PathPlatform } from '../../shared/path-containment'
import type { SecretFailure, SecretMoveResult, SecretRef } from '../../shared/setting-definitions/secret'
import { isRecord } from '../../shared/util/as-object'
import { createSerially } from '../../shared/util/serially'
import { createStateSource } from '../page/state-source'
import type { Logger } from '../ports/logger'
import type { WorktreeLinks } from '../ports/project-places'
import { maySetRights, type ServersRefusal, type SettingCaller, type SettingsSource } from '../ports/settings-store'
import { withoutSecrets, type CoreSettingsLayer } from './moves'
import { createOldValues } from './old-server-values'
import { createOldServerLists, KEY, STEPS, type Target } from './old-server-lists'
import { ALL, FOLDERS, hasUnfitting, plaintextsIn, withoutPlaintexts } from './plaintext-servers'
import type { SecretBox } from './secret-move'
import { createStoredServerLists, placesOf, targetOf, type ServerLists, type Stored } from './stored-server-lists'

type Content = Readonly<Record<string, unknown>>
const TARGETS = ['app', 'folders'] as const

/** Jeder Schritt, vor dem eine Kopie von `settings.json` entstand: Auch darin darf kein Klartext bleiben. */
const COPIES = [1, 2, 3, 4, 5]

/** Eine Änderung aus dem Formular an der Liste eines Orts. */
interface ServerListChange {
  readonly folder?: AbsolutePath | undefined
  readonly change: McpServerChange
}

/** Eine Liste, fertig zum Schreiben: Jeder Wert ist ein Verweis. */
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
  worktrees: WorktreeLinks
  paths: PathPlatform
}

const refsOf = ({ lists }: ServerLists): SecretRef[] =>
  [...lists.values()].flat().flatMap((one) => Object.values(envOf(one)))

const nameOf = (change: number, variable: string) => JSON.stringify([change, variable])

/** Die Variablen des Servers, den eine Änderung setzt. */
const setEnv = ({ change }: ServerListChange) => ('set' in change ? envOf<string | SecretRef>(change.set) : {})

/** Die Werte der Variablen, zu denen `textOf` einen Text gibt, unter ihrem Namen (`nameOf`). */
const valuesIn = (
  changes: readonly ServerListChange[],
  textOf: (value: string | SecretRef, folder: AbsolutePath | null) => string | undefined
): Record<string, string> =>
  Object.fromEntries(
    changes.flatMap((one, index) =>
      Object.entries(setEnv(one)).flatMap(([name, value]) => {
        const text = textOf(value, one.folder ?? null)
        return text === undefined ? [] : [[nameOf(index, name), text] as const]
      })
    )
  )

/** `list` mit dem gesetzten Server an der Stelle von `replaces`, sonst am Ende. */
function withServer(list: Stored, server: StoredMcpServer, replaces: string | undefined): Stored {
  if (!list.some(({ name }) => name === replaces)) return [...list, server]
  return list.map((one) => (one.name === replaces ? server : one))
}

export function createServerLists({ layer, source, secrets, log, worktrees, paths }: Parts) {
  const serially = createSerially()
  const old = createOldValues()
  const oldPlace = createOldServerLists({ layer, source, paths })
  const pendingAt = oldPlace.at
  const plainLists = oldPlace.lists
  const { layerLists, listsOf, listAt, startAt } = createStoredServerLists({
    layer,
    source,
    old,
    oldPlace,
    worktrees,
    paths
  })
  const changes = createStateSource<[]>()
  /** Verweise aus den Listen, die vielleicht keine mehr nennt (`tidy`). */
  const spare = new Map<string, SecretRef>()
  let result: SecretMoveResult = { moved: true }
  const idOf = (folder: string) => folderKey(folder, paths)
  const at = placesOf(paths)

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
    // Nur die eine Liste und ohne jeden Klartext: Der alte Wert selbst ist die Sicherung, bis alles abgelegt ist.
    const list = target === 'app' ? ALL : FOLDERS
    const backUp = () => source.backUp(version, (old) => ({ [list]: withoutSecrets(old)[list] }))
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

  /**
   * Steht in einer der alten Dateien noch Klartext? Auch, wenn sich eine nicht lesen lässt oder eine Liste darin nicht
   * passt: Er könnte darin stehen.
   */
  function hasPlaintext(): boolean {
    const contents = source.contents(COPIES)
    return (
      'reason' in contents ||
      contents.some((content) => hasUnfitting(content) || plaintextsIn(content, idOf).length > 0)
    )
  }

  /**
   * Welcher Klartext nach dem Umzug noch dasteht: In `settings.json` geht gleicher, abweichender bleibt. Aus den Kopien
   * geht jeder, auch der eines Servers, den es nicht mehr gibt, und jede Liste, die nicht passt: Ein früherer Stand legte sie mit der ganzen Datei an.
   */
  async function clean(): Promise<SecretMoveResult> {
    if (TARGETS.some(oldPlace.isUnread)) return { reason: 'failed' }
    if (TARGETS.some((target) => pendingAt(target))) return { moved: true }
    if (!hasPlaintext()) return { moved: true }
    const held = await heldValues()
    const isMoved = TARGETS.every((target) => layer.hasMoved(STEPS[target], target))
    const failed = source.rewrite(COPIES, (one, isCopy) =>
      isCopy && isMoved
        ? withoutSecrets(one)
        : withoutPlaintexts(one, idOf, (place, value) => held.get(place) === value)
    )
    return failed || hasPlaintext() ? { reason: 'plaintext-left' } : { moved: true }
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
  function hasOnlyKnownRefs(changes: readonly ServerListChange[]): boolean {
    // Auch, was ein gescheitertes Speichern übrig ließ: Der nächste Versuch aus demselben Formular nennt es wieder.
    const known = new Map([...spare, ...knownRefs()])
    return changes
      .flatMap((one) => Object.values(setEnv(one)))
      .every((value) => !isSecretRef(value) || known.has(old.follow(value).secret))
  }

  /** Warum sich eine Änderung an der Liste, wie sie jetzt gespeichert ist, nicht machen lässt. */
  function refusalOf({ folder, change }: ServerListChange): 'duplicate' | 'invalid' | undefined {
    if (!('set' in change)) return undefined
    const others = startAt(folder ?? null).filter(({ name }) => name !== change.replaces)
    if (others.some(({ name }) => name === change.set.name)) return 'duplicate'
    return others.length < MCP_SERVERS_MAX ? undefined : 'invalid'
  }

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
      (one) =>
        oldPlace.atPlace(one.folder ?? null) &&
        Object.values(setEnv(one)).some((value) => oldValueOf(value) === undefined)
    )

  /** Bringt alles in den Schlüsselbund, was die Änderungen brauchen. Scheitert das, ist noch nichts geschrieben. */
  async function prepare(
    changes: readonly ServerListChange[]
  ): Promise<{ refs: Readonly<Record<string, SecretRef>> } | { reason: SecretFailure }> {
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
    return { refs: { ...put.refs, ...taken.refs } }
  }

  /** Die Liste, wie sie jetzt gespeichert ist, mit der Änderung; `refs` sind die Verweise auf neu Abgelegtes. */
  function readyList(
    { folder, change }: ServerListChange,
    index: number,
    refs: Readonly<Record<string, SecretRef>>
  ): ReadyList {
    const at = folder ?? null
    const list = startAt(at)
    if ('remove' in change) return { folder: at, list: list.filter(({ name }) => name !== change.remove) }
    const server = mapEnv<string | SecretRef, SecretRef>(
      change.set,
      (value, name) => refs[nameOf(index, name)] ?? old.follow(value as SecretRef)
    )
    return { folder: at, list: withServer(list, server, change.replaces) }
  }

  /** Nimmt die Liste ihrem Ort einen Server? Dann kommt sie zuletzt: Ein verschobener steht sonst kurz in keiner. */
  function losesServer({ folder, list }: ReadyList): boolean {
    const names = new Set(list.map(({ name }) => name))
    return (listAt(folder) ?? []).some(({ name }) => !names.has(name))
  }

  /** Eine nach der anderen, bis eine scheitert; `written` sind die davor. */
  function writeAll(
    lists: readonly ReadyList[],
    caller: SettingCaller
  ): { reason: string; written: readonly ReadyList[] } | undefined {
    const [last, first] = [lists.filter(losesServer), lists.filter((one) => !losesServer(one))]
    const ordered = [...first, ...last]
    for (const [index, one] of ordered.entries()) {
      const failed = write(one, caller)
      if (failed) return { ...failed, written: ordered.slice(0, index) }
    }
    return undefined
  }

  /** Der gesetzte Server, wenn seine Liste unter den geschriebenen ist, mit den Verweisen, die auch das Fenster bekommt. */
  function writtenServer(
    changes: readonly ServerListChange[],
    lists: readonly ReadyList[],
    written: readonly ReadyList[]
  ): StoredMcpServer | undefined {
    for (const [index, { change }] of changes.entries()) {
      const ready = lists[index]
      if (!('set' in change) || !ready || !written.includes(ready)) continue
      return (listAt(ready.folder) ?? ready.list).find(({ name }) => name === change.set.name)
    }
    return undefined
  }

  /** Ersetzt die neue Ablage eine kaputte? Dann nannte jene vielleicht Verweise, die jetzt in keiner Liste stehen. */
  const isReplaced = (target: Target): boolean =>
    listsOf(target).gaps || layer.stateOf(STEPS[target], target) === 'unknown'

  /**
   * Entfernt, was keine Liste mehr nennt: nach einem Fehler nur das eben Abgelegte (`added`), und nichts, solange eine
   * Liste nicht lesbar ist. Der Rest wartet in `spare` auf das nächste Speichern. Fehlen vielleicht Listen, geht nur, was
   * vor diesem Speichern noch in einer stand (`before`): Das nahm der Nutzer eben selbst heraus.
   */
  function tidy(added: readonly SecretRef[], before: Iterable<SecretRef>, isSaved: boolean): void {
    if (TARGETS.some((target) => listsOf(target).unreadable.length > 0)) return
    const named = knownRefs()
    const known = TARGETS.some(isReplaced) ? [...before, ...added] : [...spare.values()]
    const unused = (isSaved ? known : added).filter((ref) => !named.has(ref.secret) && old.valueOf(ref) === undefined)
    secrets.drop(...unused)
    for (const { secret } of unused) spare.delete(secret)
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

  /** Ob sich die Änderungen gerade machen lassen, gemessen an den Listen, wie sie jetzt gespeichert sind. */
  function checked(changes: readonly ServerListChange[]): ServersRefusal | undefined {
    if (changes.some(isBlind)) return refused('io')
    const reason = changes.map(refusalOf).find((one) => one !== undefined)
    // Das Fenster kannte den anderen Server vielleicht nicht.
    if (reason) tell()
    return reason && { reason }
  }

  async function save(
    changes: readonly ServerListChange[],
    caller: SettingCaller
  ): Promise<{ ok: true } | ServersRefusal> {
    if (!maySetRights(caller, false)) return { reason: 'not-allowed' }
    const early = checked(changes)
    if (early) return early
    if (!hasOnlyKnownRefs(changes)) return { reason: 'invalid' }
    const ready = await prepare(changes)
    if ('reason' in ready) return ready
    const added = Object.values(ready.refs)
    // Ab hier ohne Warten. Bis eben kann ein anderer Prozess etwas geändert oder die Datei gesperrt haben.
    const late = checked(changes)
    if (late) {
      secrets.drop(...added)
      return late
    }
    const before = knownRefs()
    for (const ref of [...before.values(), ...added]) spare.set(ref.secret, ref)
    const lists = changes.map((one, index) => readyList(one, index, ready.refs))
    const failed = writeAll(lists, caller)
    tidy(added, before.values(), !failed)
    tell()
    if (!failed) return { ok: true }
    const written = writtenServer(changes, lists, failed.written)
    return { ...refused(failed.reason), ...(written && { written }) }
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
    /** Ändert Listen aus dem Formular, nur für den Besitzer. Neue Werte gehen zuerst in den Schlüsselbund. */
    save: (changes: readonly ServerListChange[], caller: SettingCaller) =>
      serially('servers', () => save(changes, caller)),
    open,
    standing: () => result,
    /** Hört, wenn sich Listen oder Zustand geändert haben können. */
    onChange: (listener: () => void) => changes.on(listener)
  }
}
export type OllamaServerLists = ReturnType<typeof createServerLists>
