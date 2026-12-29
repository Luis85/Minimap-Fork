/**
 * Die Bestände, die es erst nach Beta 9 gibt (release/09), gelesen wie in `profile-inventory.testutil.ts`: Konten,
 * Register der Sessions, Einstellungsschicht, Whiteboards, Fragen der Agenten, Prüfdaten, Erweiterungen und Geräte.
 */
import { join } from 'node:path'
import { createAppData } from '@src/main/adapters/app-data'
import { nodeClientTokenFile } from '@src/main/adapters/app-data/client-token-file'
import { nodeDeviceFile } from '@src/main/adapters/app-data/device-file'
import { sealedSecretStore } from '@src/main/adapters/app-data/secret-store'
import { extensionSettingValues, jsonSettingValues } from '@src/main/adapters/app-data/setting-values'
import { jsonWhiteboards } from '@src/main/adapters/app-data/whiteboard-profile'
import { workContextDatabase } from '@src/main/adapters/sqlite/work-context-worker'
import { fileGrantJournal } from '@src/main/adapters/grant-journal'
import { noSettingsEvents } from '@src/main/app/settings-events'
import { settingsLayerOver } from '@src/main/app/settings-layer-parts'
import { openSettings } from '@src/main/settings'
import type { AppData } from '@src/main/ports/app-data'
import type { Logger } from '@src/main/ports/logger'
import type { Profile } from '@src/main/ports/profile'
import { contentOf } from '@src/main/ports/stored-content'
import { workContextClient, type WorkContextStore } from '@src/main/ports/work-context-store'
import type { WorkflowCipher } from '@src/main/ports/workflow-cipher'
import { readAccounts } from '@src/shared/accounts/register'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { readCliCallFile } from '@src/shared/cli-calls/overrides'
import { readCliCallPaths } from '@src/shared/cli-calls/stored'
import { folderKey } from '@src/shared/path-containment'
import { PROMPT_CATALOGUE } from '@src/shared/prompts/catalogue'
import { readPromptFile } from '@src/shared/prompts/prompt-file'
import { readSessionRecord } from '@src/shared/sessions/session-record'
import { SETTING_KEYS } from '@src/shared/settings'
import { asObject } from '@src/shared/util/as-object'
import { memoryFiles } from '@tests/fakes/memory-files'
import { A, folder, paths, perRoot, ROOTS, valueOf, type Entries, type Inventory } from './profile-migration.testutil'

/** Ohne die Chats: Sie haben seit remote-control/375 eigene Dateien und einen eigenen Speicher. */
export type StoredProfile = Omit<Profile, 'history'>

const TICKET = '.scratch/übersicht/issues/01.md'

/** Ein Schlüsselbund ohne System: Verschlüsselt ist hier nur umgedreht, wie beim Erzeugen der Beispiele. */
const turned = async (text: string) => ({ value: [...text].toReversed().join('') })
const turnedCipher: WorkflowCipher = { seal: turned, open: turned }

/**
 * Der Index der Whiteboards ohne den Leser der Erweiterung `canvas`: Die Probe „Entfernen“ lässt diesen Test auch ohne
 * sie laufen. Was die Erweiterung daraus liest, prüfen ihre eigenen Tests.
 */
function whiteboardsIn(index: unknown): Entries {
  const { boards, groups, templates } = asObject(index)
  const rows = (section: unknown) =>
    Object.entries(asObject(section)).map(([id, row]) => ({ id, ...asObject(row) }) as Record<string, unknown>)
  return {
    boards: rows(boards).map(({ id, path, archived = false, group }) => [id, { path, archived, group }]),
    groups: rows(groups).map(({ id, name, parent }) => ({ id, name, parent })),
    templates: rows(templates).map(({ id, name, path }) => ({ id, name, path }))
  }
}

/** Die Einstellungsschicht eines Profils über den echten Ablagen. */
export const settingsLayerOn = (dataOf: (file: Parameters<typeof createAppData>[0], log: Logger) => AppData) =>
  settingsLayerOver((file, log, system) => {
    const data = dataOf(file, log)
    const store = jsonSettingValues(data, memoryFiles({}), system)
    return { store, extensions: extensionSettingValues(data, store), secrets: sealedSecretStore(data, turnedCipher) }
  })
const settingsLayer = settingsLayerOn(createAppData)

const silent = { error() {}, warn() {}, info() {} } as unknown as Logger

/** Jede Einstellung, wie sie gilt, und die Server von Ollama je Ordner mit ihren Geheimnissen. */
async function settingsOf({ settings: store }: StoredProfile, target: string): Promise<Inventory> {
  const file = (...parts: string[]) => absolutePath(join(target, ...parts))
  const base = settingsLayer(file, silent, paths, noSettingsEvents)
  const settings = openSettings({ store, base, broadcast() {}, log: silent })
  const servers = { A: await settings.ollamaServers(A) }
  return {
    einstellungen: Object.fromEntries(SETTING_KEYS.map((key) => [key, settings.get(key)])),
    ollamaServer: servers
  }
}

function accountsAndSessions({
  accounts,
  bindings,
  costs,
  origins,
  sessionRegister,
  sessionServerFiles
}: StoredProfile): Inventory {
  const host = { firstFolder: folder('.claude'), platform: paths }
  const register = asObject(contentOf(sessionRegister.read())?.['byEnvironment'])
  const rows = Object.values(register).flatMap((list) => (Array.isArray(list) ? (list as unknown[]) : []))
  return {
    konten: Object.fromEntries(readAccounts(contentOf(accounts.read()), host).accounts.map((one) => [one.id, one])),
    kontoJeSession: Object.fromEntries(bindings.accounts.load()),
    epicSessions: perRoot((root) => costs.epics.of(root)),
    agentenSessions: Object.fromEntries([...origins.agents.ids()].map((id) => [id, true])),
    register: Object.fromEntries(
      rows.flatMap((raw) => {
        const row = readSessionRecord(raw)
        return row ? [[row.id, sessionRegister.decorate(row)]] : []
      })
    ),
    registerRoh: Object.fromEntries(rows.map((raw) => [String(asObject(raw)['id']), raw])),
    serverDateien: { ...contentOf(sessionServerFiles.read()) }
  }
}

function workLater({ workflows, interactions, calls }: StoredProfile, data: AppData): Inventory {
  const whiteboards = jsonWhiteboards(data)
  const questions = interactions.questions((stored, asked) => stored === asked, {
    lives: () => true,
    retention: () => 'session'
  })
  const cli = contentOf(calls.cliCalls.read())
  return {
    entscheidungen: perRoot((root) => contentOf(data.read('autopilot-decisions.json'))?.[folderKey(root, paths)]),
    rueckfragen: perRoot((root) => contentOf(data.read('autopilot-questions.json'))?.[folderKey(root, paths)]),
    laufSummen: perRoot((root) => contentOf(data.read('autopilot-run-counts.json'))?.[folderKey(root, paths)]),
    vorschlaege: { alle: valueOf(workflows.proposals.read())?.entries },
    seiten: perRoot((root) => {
      const stored = questions.load(root)
      if ('reason' in stored) return stored
      // Die Zeiten aller Fassungen rechnet das Laden nur aus; in der Datei stehen sie wie bisher.
      return { interactions: stored.interactions.map(({ times: _times, ...rest }) => rest), losses: stored.losses }
    }),
    seitenZustellung: perRoot((root) => questions.pending(root)),
    seitenSchalter: perRoot((root) => interactions.settings.read(root)),
    whiteboards: whiteboardsIn(whiteboards.index.read()),
    whiteboardAnsichten: { ...asObject(whiteboards.views.read()) },
    cliAufrufe: { ...readCliCallFile(cli).programs, ...readCliCallPaths(cli).paths },
    prompts: { ...readPromptFile(contentOf(calls.prompts.read()), PROMPT_CATALOGUE).overrides }
  }
}

/** Ohne die eingebaute Tabelle: Die ändert jede Fassung. */
function ownPrices(costs: Profile['costs']): unknown {
  const read = costs.readPrices()
  return read.ok ? read.value.table.own : read.reason
}

function reviews({ reviews: port, costs, extensions, windows }: StoredProfile): Inventory {
  return {
    pruefAuftraege: perRoot((root) => port.assignment(root, TICKET)),
    pruefNotizen: perRoot((root) => port.documents.notes(root, TICKET)),
    pruefVerlauf: perRoot((root) => port.history.read(root)),
    pruefZeiten: perRoot((root) => port.times(root, '.scratch')),
    pruefBelege: perRoot((root) => port.evidence(root, TICKET)),
    pruefChats: perRoot((root) => [...(port.links(root)?.links ?? [])]),
    unabhaengig: perRoot((root) => {
      const store = port.independent(Date.now)
      return [store.enabled(root), store.read(root, TICKET)]
    }),
    kostenbuch: perRoot((root) => costs.readBook(root)),
    preise: { eigene: ownPrices(costs), rechner: costs.machine() },
    erweiterungen: {
      vertrauen: extensions.trusted(A),
      entwicklung: extensions.development(),
      erteilungen: extensions.grants(),
      daten: extensions.loadData('probe')
    },
    seitenleiste: perRoot((root) => windows.sidebar.remembered(root))
  }
}

/** Der Bestand der Arbeitsstände ohne eigenen Thread. */
export function workContextsAt(path: string): WorkContextStore {
  const execute = workContextDatabase(path)
  return workContextClient(async (request) => execute(structuredClone(request)))
}

/** Die Arbeitsstände der zwei Ordner mit Inhalt und Entwürfen. */
async function workContexts(target: string): Promise<Inventory> {
  const store = workContextsAt(join(target, 'work-contexts.sqlite'))
  const found: Inventory = { arbeitsstandInhalte: {}, arbeitsstandEntwuerfe: {} }
  for (const [name, root] of Object.entries(ROOTS)) {
    const bound = valueOf(await store.bind(checkoutFacts(name, root)))
    if (bound.kind !== 'bound') throw new Error(`Projekt ${name} nicht zugeordnet: ${bound.cause}`)
    for (const { id } of valueOf(await store.list(bound.projectId))) {
      found['arbeitsstandInhalte']![id] = valueOf(await store.read(bound.projectId, id))
      found['arbeitsstandEntwuerfe']![id] = valueOf(await store.drafts(bound.projectId, id))
    }
  }
  valueOf(await store.close())
  return found
}

/** Woran ein Ordner wiedererkannt wird; Nummern statt der echten, damit das Beispiel überall gilt. */
export const checkoutFacts = (name: string, root: AbsolutePath) => ({
  kind: 'folder' as const,
  path: root,
  folder: `1:${name === 'A' ? 11 : 12}:1700000000000000001`,
  anchor: `1:${name === 'A' ? 11 : 12}:1700000000000000001`,
  anchorPath: root
})

async function access({ inbox }: StoredProfile, target: string): Promise<Inventory> {
  const at = (name: string): string => join(target, 'agent-api', name)
  const journal = fileGrantJournal(join(target, 'agent-api')).read()
  return {
    geraete: { alle: await nodeDeviceFile(at('devices.json'), at('alt.json')).read() },
    clientTokens: { alle: await nodeClientTokenFile(at('clients.json')).read() },
    erteilungen: { alle: journal },
    notstopp: perRoot((root) => inbox.stopped(root))
  }
}

export async function laterInventory(profile: StoredProfile, data: AppData, target: string): Promise<Inventory> {
  return {
    ...(await settingsOf(profile, target)),
    ...accountsAndSessions(profile),
    ...workLater(profile, data),
    ...reviews(profile),
    ...(await access(profile, target)),
    ...(await workContexts(target))
  }
}
