/**
 * Die Variablen der MCP-Server von Ollama, wie sie bis app-rahmen/133 im Klartext in `settings.json` standen: finden und
 * herausnehmen, auch aus Servern, die sonst nicht passen. Rein; die Dateien hält `SettingsSource`.
 */
import * as v from 'valibot'
import { sameJson } from '../../shared/interactions/canonical-json'
import { plainMcpServerList, type McpServer } from '../../shared/local-agent/mcp-servers'
import type { SettingKey } from '../../shared/settings'
import { isRecord } from '../../shared/util/as-object'

type Content = Readonly<Record<string, unknown>>

export const ALL: SettingKey = 'ollamaMcpServers'
export const FOLDERS: SettingKey = 'ollamaFolderMcpServers'

/** Eine Liste, wie sie bis app-rahmen/133 aussah; passt etwas nicht ganz, keine: Es könnte gerade etwas verbieten. */
export function plainList(raw: unknown): McpServer[] | undefined {
  const read = v.safeParse(plainMcpServerList, raw)
  return read.success && sameJson(read.output, raw) ? read.output : undefined
}

/**
 * `content` nur mit den Listen, die passen. In einer anderen kann ein Geheimnis an jeder Stelle stehen, etwa in `env` als
 * Liste oder in `headers`; finden und einzeln herausnehmen lässt es sich dort nicht.
 */
export function fittingOnly(content: Content): Content {
  const { [ALL]: all, [FOLDERS]: folders, ...others } = content
  const fitting = isRecord(folders) && Object.entries(folders).filter(([, list]) => plainList(list) !== undefined)
  return {
    ...others,
    ...(all !== undefined && plainList(all) && { [ALL]: all }),
    ...(fitting && { [FOLDERS]: Object.fromEntries(fitting) })
  }
}

/** Steht darin eine Liste, die nicht passt? Dann kann niemand sagen, ob sie Klartext enthält. */
export const hasUnfitting = (content: Content): boolean => !sameJson(fittingOnly(content), content)

/** Wo ein Wert steht: Ordner (`null` für alle), Server und Variable, als Text für eine Liste mit Namen. */
export const placeOf = (folder: string | null, server: string, variable: string): string =>
  JSON.stringify([folder, server, variable])

/** `change` für jede Variable mit Klartext in einer Liste von Servern; `undefined` nimmt sie heraus. */
function eachIn(
  list: unknown,
  change: (server: string, variable: string, value: string) => string | undefined
): unknown {
  if (!Array.isArray(list)) return list
  const without = (holder: Content, name: string): Content => {
    if (!isRecord(holder['env'])) return holder
    const env = Object.entries(holder['env']).flatMap(([variable, value]) => {
      const next = typeof value === 'string' ? change(name, variable, value) : value
      return next === undefined ? [] : [[variable, next]]
    })
    return { ...holder, env: Object.fromEntries(env) as Content }
  }
  return list.map((server: unknown) => {
    if (!isRecord(server)) return server
    const name = String(server['name'])
    // Ein `env` neben `transport` gehört zu keiner Form der App, wäre aber genauso lesbar.
    const outer = without(server, name)
    return isRecord(outer['transport']) ? { ...outer, transport: without(outer['transport'], name) } : outer
  })
}

function eachPlaintext(
  content: Content,
  change: (folder: string | null, server: string, variable: string, value: string) => string | undefined
): Content {
  const folders = content[FOLDERS]
  return {
    ...content,
    ...(content[ALL] !== undefined && { [ALL]: eachIn(content[ALL], (...at) => change(null, ...at)) }),
    ...(isRecord(folders) && {
      [FOLDERS]: Object.fromEntries(
        Object.entries(folders).map(([folder, list]) => [folder, eachIn(list, (...at) => change(folder, ...at))])
      )
    })
  }
}

/** Jeder Klartext in `content` mit seinem Ort. `idOf` gibt dem Ordner seinen Schlüssel. */
export function plaintextsIn(content: Content, idOf: (folder: string) => string): [place: string, value: string][] {
  const found: [string, string][] = []
  eachPlaintext(content, (folder, server, variable, value) => {
    found.push([placeOf(folder === null ? null : idOf(folder), server, variable), value])
    return value
  })
  return found
}

/** `content` ohne jeden Klartext, zu dem `isMoved` ja sagt; `undefined`, wenn keiner dabei war. */
export function withoutPlaintexts(
  content: Content,
  idOf: (folder: string) => string,
  isMoved: (place: string, value: string) => boolean
): Content | undefined {
  let isChanged = false
  const next = eachPlaintext(content, (folder, server, variable, value) => {
    if (!isMoved(placeOf(folder === null ? null : idOf(folder), server, variable), value)) return value
    isChanged = true
    return undefined
  })
  return isChanged ? next : undefined
}
