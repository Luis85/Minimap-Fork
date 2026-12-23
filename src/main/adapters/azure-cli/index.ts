/**
 * Adapter zum Port `AzureDevOps` über die `az` CLI mit der Erweiterung `azure-devops` (azure-devops/02, ADR 0050). Jeder
 * Vorgang hat feste Argumente. Die Adresse entsteht nur aus dem geprüften Namen; `az` schickt die Anmeldung an jede
 * Adresse, die es als `--org` bekommt. Es installiert nichts und meldet niemanden an.
 */
import { homedir } from 'node:os'
import * as v from 'valibot'
import { checkedConnection, organizationUrl, type AzureConnection } from '../../../shared/azure-devops/connection'
import type { AzureAnswer, AzureDevOps } from '../../ports/azure-devops'
import type { PlatformId } from '../../ports/host-platform'
import { createBodyFiles } from './body-file'
import { azEnvironment, azProgram, type AzProgram } from './program'
import { refusalOf } from './refusal'
import { runAz } from './run'
import { createSlots } from './slots'
import {
  batchBody,
  idsAnswer,
  itemsAnswer,
  openQuery,
  standingsAnswer,
  standingsBody,
  textFieldsAnswer,
  typesAnswer
} from './work-items'

/** Je Aufruf. */
const TIMEOUT_MS = 90_000
const CALLS_AT_ONCE = 2
const API_VERSION = '7.1'

export interface AzureCliOptions {
  /** Ein eigener Ordner unter den App-Daten für die Bodys von `invoke`; sein Inhalt gehört nur diesem Adapter. */
  bodyFolder: string
  env?: Readonly<Record<string, string | undefined>>
  home?: string
  /** Im Test der Ersatz für `az`. */
  program?: () => AzProgram | undefined
  timeoutMs?: number
}

const versionSchema = v.looseObject({ extensions: v.optional(v.record(v.string(), v.unknown()), {}) })
const projectAnswer = v.object({ id: v.string(), name: v.string() })

function parsed(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

/**
 * Die Argumente der Verbindung, oder `undefined`: `az` ersetzt einen Wert, der mit `@` beginnt, durch den Inhalt der
 * genannten Datei, auch hinter `=`. Das Schema lässt kein `@` durch; geprüft wird hier noch einmal, direkt vor dem Aufruf.
 * Mit `=` ist ein Wert mit `-` am Anfang keine Option.
 */
function target(connection: AzureConnection): { org: string; project: string } | undefined {
  const checked = checkedConnection(connection)
  if (!checked) return undefined
  return { org: `--org=${organizationUrl(checked.organization)}`, project: checked.project }
}

export function azureCliOn(system: PlatformId, options: AzureCliOptions): AzureDevOps {
  const { env = process.env, home = homedir(), timeoutMs = TIMEOUT_MS } = options
  const program = options.program ?? (() => azProgram(system, env, home))
  const slot = createSlots(CALLS_AT_ONCE)
  const withBody = createBodyFiles(options.bodyFolder)

  /** Ein Aufruf mit JSON als Antwort. */
  async function read<S extends v.GenericSchema>(
    args: readonly string[],
    answer: S,
    signal: AbortSignal
  ): Promise<AzureAnswer<v.InferOutput<S>>> {
    const az = program()
    if (!az) return { reason: 'program-missing' }
    const run = await slot(signal, () =>
      runAz(az, [...args, '--output', 'json'], { system, cwd: home, env: azEnvironment(env), signal, timeoutMs })
    )
    if (!run) return { reason: 'cancelled' }
    if ('reason' in run) return run
    if (run.exitCode !== 0) return { reason: refusalOf(run.stderr) }
    const value = v.safeParse(answer, parsed(run.stdout))
    return value.success ? { value: value.output } : { reason: 'unavailable' }
  }

  /**
   * `az devops invoke` für Work Items: `resource` und `extra` stehen fest im Adapter, nie kommt etwas davon von außen. Mit
   * `body` ist es ein POST; die beiden Ressourcen, die es dafür gibt, lesen nur.
   */
  async function workItemCall<S extends v.GenericSchema>(
    connection: AzureConnection,
    resource: 'workItemTypes' | 'fields' | 'wiql' | 'workItemsBatch',
    call: { body?: unknown; extra?: readonly string[] },
    answer: S,
    signal: AbortSignal
  ): Promise<AzureAnswer<v.InferOutput<S>>> {
    const at = target(connection)
    if (!at) return { reason: 'unavailable' }
    const args = [
      'devops',
      'invoke',
      at.org,
      '--area=wit',
      `--resource=${resource}`,
      `--route-parameters=project=${at.project}`,
      ...(call.extra ?? []),
      `--api-version=${API_VERSION}`,
      '--detect',
      'false'
    ]
    if (call.body === undefined) return read(args, answer, signal)
    const post = (file: string) => read([...args, '--http-method=POST', `--in-file=${file}`], answer, signal)
    return (await withBody(call.body, post)) ?? { reason: 'unavailable' }
  }

  return {
    async project(connection, signal) {
      const at = target(connection)
      if (!at) return { reason: 'unavailable' }
      const version = await read(['version'], versionSchema, signal)
      if ('reason' in version) return version
      if (!('azure-devops' in version.value.extensions)) return { reason: 'extension-missing' }
      const args = ['devops', 'project', 'show', at.org, `--project=${at.project}`, '--detect', 'false']
      return read(args, projectAnswer, signal)
    },
    workItemTypes: (connection, signal) => workItemCall(connection, 'workItemTypes', {}, typesAnswer, signal),
    openWorkItemIds(connection, types, limit, signal) {
      const call = { body: { query: openQuery(types) }, extra: [`--query-parameters=$top=${limit}`] }
      return workItemCall(connection, 'wiql', call, idsAnswer, signal)
    },
    workItemTextFields: (connection, signal) => workItemCall(connection, 'fields', {}, textFieldsAnswer, signal),
    workItems: (connection, ids, texts, signal) =>
      workItemCall(connection, 'workItemsBatch', { body: batchBody(ids, texts) }, itemsAnswer, signal),
    workItemStandings: (connection, ids, signal) =>
      workItemCall(connection, 'workItemsBatch', { body: standingsBody(ids) }, standingsAnswer, signal)
  }
}
