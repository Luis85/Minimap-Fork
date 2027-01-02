/**
 * Was dieses Gerät sich merkt: das gewählte Projekt, die Ordnung der Chats und womit ein neuer Chat beginnt (remote-control/45). Im `localStorage` neben dem Zugang: Die Handyseite
 * hat keine App-Daten, und jedes Gerät hat seine eigenen Vorgaben. Es steht nur da, was der Nutzer selbst wählte.
 */
import * as v from 'valibot'
import { remoteProfile } from '../../../shared/remote'
import { chatGroupings, chatSorts, usualOrder, type ChatOrder } from './sessions/session-groups'

export const startDefaults = v.object({
  provider: v.exactOptional(v.string()),
  model: v.exactOptional(v.string()),
  /** `null`: Anbieterstandard. */
  effort: v.exactOptional(v.nullable(v.string())),
  profile: v.exactOptional(remoteProfile),
  folder: v.exactOptional(v.picklist(['main', 'worktree']))
})
export type StartDefaults = v.InferOutput<typeof startDefaults>

const KEY = 'minimap-start-defaults'

export function storedDefaults(): StartDefaults {
  try {
    const read = v.safeParse(startDefaults, JSON.parse(localStorage.getItem(KEY) ?? ''))
    return read.success ? read.output : {}
  } catch {
    return {}
  }
}

export function storeDefaults(value: StartDefaults): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(value))
  } catch {
    // Behält der Browser nichts, gelten sie bis zum Neuladen.
  }
}

/** Gruppierung und Sortierung der Chats (remote-control/96); was sich nicht lesen lässt, gilt wie nicht gewählt. */
const ORDER = 'minimap-chat-order'
const chatOrder = v.object({
  group: v.fallback(v.picklist(chatGroupings), usualOrder().group),
  sort: v.fallback(v.picklist(chatSorts), usualOrder().sort)
})

export function storedOrder(): ChatOrder {
  try {
    const read = v.safeParse(chatOrder, JSON.parse(localStorage.getItem(ORDER) ?? ''))
    return read.success ? read.output : usualOrder()
  } catch {
    return usualOrder()
  }
}

export function storeOrder(value: ChatOrder): void {
  try {
    localStorage.setItem(ORDER, JSON.stringify(value))
  } catch {
    // Behält der Browser nichts, gilt sie bis zum Neuladen.
  }
}

/** Ob dieses Gerät mitteilt, welche Session offen steht (remote-control/252); gespeichert wird nur ein Nein. */
const SILENT = 'minimap-silent-view'

export function storedTelling(): boolean {
  try {
    return localStorage.getItem(SILENT) === null
  } catch {
    return true
  }
}

export function storeTelling(on: boolean): void {
  try {
    if (on) localStorage.removeItem(SILENT)
    else localStorage.setItem(SILENT, 'true')
  } catch {
    // Behält der Browser nichts, gilt die Wahl bis zum Neuladen.
  }
}

/** Das gewählte Projekt (remote-control/83); mit dem Zugang verschwindet es. */
const PROJECT = 'minimap-project'

export function storedProject(): string {
  try {
    return localStorage.getItem(PROJECT) ?? ''
  } catch {
    return ''
  }
}

/** Leer: alle Projekte. */
export function storeProject(name: string): void {
  try {
    if (name) localStorage.setItem(PROJECT, name)
    else localStorage.removeItem(PROJECT)
  } catch {
    // Behält der Browser nichts, gilt die Wahl bis zum Neuladen.
  }
}

/** Je Gerät die letzte Wahl zwischen Baum und Agenten. */
const CHAT_VIEW = 'minimap-chat-view'
export function storedAgentView(): boolean {
  try {
    return localStorage.getItem(CHAT_VIEW) !== 'sessions'
  } catch {
    return true
  }
}
export function storeAgentView(chosen: boolean): void {
  try {
    localStorage.setItem(CHAT_VIEW, chosen ? 'agents' : 'sessions')
  } catch {
    // Ohne Speicher gilt die Wahl bis zum Neuladen.
  }
}

/** Je Projekt und Adresse nur die Abweichung von der normalen Liste, ohne Namen oder Nachrichten. */
const places = v.array(v.tuple([v.string(), v.picklist(['favorite', 'hidden'])]))
const DIRECTORY = 'minimap-agent-places'
export type AgentPlacement = v.InferOutput<typeof places>[number][1]
const DEFAULTS = 'minimap-project-agents'
const defaults = v.array(v.tuple([v.string(), v.string()]))

export const storedPlaces = () => readPairs(DIRECTORY, places)
export const storePlaces = (value: Map<string, AgentPlacement>) => storePairs(DIRECTORY, value)
export const storedAgents = () => readPairs(DEFAULTS, defaults)
export const storeAgents = (value: Map<string, string>) => storePairs(DEFAULTS, value)

function readPairs<T extends string>(key: string, schema: v.GenericSchema<unknown, [string, T][]>) {
  try {
    const read = v.safeParse(schema, JSON.parse(localStorage.getItem(key) ?? '[]'))
    if (read.success) return new Map(read.output)
  } catch {
    // Im privaten Modus reicht der Speicher der Seite.
  }
  return new Map<string, T>()
}
function storePairs(key: string, value: ReadonlyMap<string, string>) {
  try {
    if (value.size) localStorage.setItem(key, JSON.stringify([...value]))
    else localStorage.removeItem(key)
  } catch {
    // Die Wahl bleibt bis zum Neuladen erhalten.
  }
}
