/**
 * Adapter zum Port `AzureDevOps` über die `az` CLI mit der Erweiterung `azure-devops` (azure-devops/02, ADR 0050). Jeder
 * Vorgang hat feste Argumente. Die Adresse entsteht nur aus dem geprüften Namen; `az` schickt die Anmeldung an jede
 * Adresse, die es als `--org` bekommt. Es installiert nichts und meldet niemanden an.
 */
import { homedir } from 'node:os'
import * as v from 'valibot'
import { checkedConnection, organizationUrl, type AzureConnection } from '../../../shared/azure-devops/connection'
import { isSafeRefName } from '../../../shared/git/ref-name'
import { isRepository } from '../../../shared/azure-devops/origin'
import {
  POLICIES_AT_ONCE,
  PULL_REQUESTS_AT_ONCE,
  RUNS_AT_ONCE,
  type AzureAnswer,
  type AzureDevOps
} from '../../ports/azure-devops'
import type { PlatformId } from '../../ports/host-platform'
import { createBodyFiles } from './body-file'
import { azEnvironment, azProgram, type AzProgram } from './program'
import * as answers from './pull-requests'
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
/** Azure DevOps als Empfänger des Tokens, für `az rest`; dieselbe Kennung nutzt die Erweiterung. */
const AZURE_DEVOPS_RESOURCE = '499b84ac-1321-427f-aa17-267ca6975798'

export interface AzureCliOptions {
  /** Ein eigener Ordner unter den App-Daten für die Bodys von `invoke`; sein Inhalt gehört nur diesem Adapter. */
  bodyFolder: string
  env?: Readonly<Record<string, string | undefined>>
  home?: string
  /** Im Test der Ersatz für `az`. */
  program?: () => AzProgram | undefined
  timeoutMs?: number
}

const NO_DETECT = ['--detect', 'false']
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

  /** Ein GET mit der Anmeldung von `az login`; der Pfad steht fest im Adapter, die Adresse entsteht aus dem geprüften Namen. */
  function rest<S extends v.GenericSchema>(
    organization: string,
    path: 'connectionData?api-version=7.1-preview' | 'projects?api-version=7.1&$top=1',
    answer: S,
    signal: AbortSignal
  ) {
    const url = `--url=${organizationUrl(organization)}/_apis/${path}`
    return read(['rest', '--method=get', `--resource=${AZURE_DEVOPS_RESOURCE}`, url], answer, signal)
  }

  /** Was zu einem PR gehört, über `invoke`. */
  async function ofPullRequest<S extends v.GenericSchema>(
    connection: AzureConnection,
    repository: string,
    number: number,
    resource: 'pullRequestThreads' | 'pullRequestStatuses' | 'pullRequestIterations',
    answer: S,
    signal: AbortSignal
  ): Promise<AzureAnswer<v.InferOutput<S>>> {
    const at = target(connection)
    if (!at || !isRepository(repository)) return { reason: 'unavailable' }
    const route = [`project=${at.project}`, `repositoryId=${repository}`, `pullRequestId=${number}`]
    const args = ['devops', 'invoke', at.org, '--area=git', `--resource=${resource}`, '--route-parameters', ...route]
    return read([...args, `--api-version=${API_VERSION}`, ...NO_DETECT], answer, signal)
  }

  /** `az repos …` in einem Repository; `undefined`, wenn dessen Name die Regeln verletzt. */
  function repositoryArgs(connection: AzureConnection, repository: string): string[] | undefined {
    const at = target(connection)
    if (!at || !isRepository(repository)) return undefined
    return [at.org, `--project=${at.project}`, `--repository=${repository}`, ...NO_DETECT]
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
      workItemCall(connection, 'workItemsBatch', { body: standingsBody(ids) }, standingsAnswer, signal),
    async pullRequests(connection, repository, { status, skip }, signal) {
      const at = repositoryArgs(connection, repository)
      if (!at) return { reason: 'unavailable' }
      const page = [`--status=${status}`, `--top=${PULL_REQUESTS_AT_ONCE}`, `--skip=${skip}`]
      return read(['repos', 'pr', 'list', ...at, ...page], answers.pullRequestsAnswer, signal)
    },
    async pullRequest(connection, number, signal) {
      const at = target(connection)
      if (!at) return { reason: 'unavailable' }
      return read(['repos', 'pr', 'show', at.org, `--id=${number}`, ...NO_DETECT], answers.pullRequestAnswer, signal)
    },
    pullRequestThreads: (connection, repository, number, signal) =>
      ofPullRequest(connection, repository, number, 'pullRequestThreads', answers.threadsAnswer, signal),
    async pullRequestPolicies(connection, number, signal) {
      const at = target(connection)
      if (!at) return { reason: 'unavailable' }
      const args = ['repos', 'pr', 'policy', 'list', at.org, `--id=${number}`, `--top=${POLICIES_AT_ONCE}`]
      return read([...args, ...NO_DETECT], answers.policiesAnswer, signal)
    },
    async pullRequestRuns(connection, number, signal) {
      const at = target(connection)
      if (!at) return { reason: 'unavailable' }
      const which = [`--branch=refs/pull/${number}/merge`, `--top=${RUNS_AT_ONCE}`, '--query-order=QueueTimeDesc']
      const args = ['pipelines', 'runs', 'list', at.org, `--project=${at.project}`, ...which]
      return read([...args, ...NO_DETECT], answers.runsAnswer, signal)
    },
    pullRequestStatuses: (connection, repository, number, signal) =>
      ofPullRequest(connection, repository, number, 'pullRequestStatuses', answers.statusesAnswer, signal),
    pullRequestIteration: (connection, repository, number, signal) =>
      ofPullRequest(connection, repository, number, 'pullRequestIterations', answers.iterationAnswer, signal),
    async branchTip(connection, repository, branch, signal) {
      const at = repositoryArgs(connection, repository)
      if (!at || !isSafeRefName(branch)) return { reason: 'unavailable' }
      return read(['repos', 'ref', 'list', ...at, `--filter=heads/${branch}`], answers.tipAnswer(branch), signal)
    },
    async account(connection, signal) {
      const checked = checkedConnection(connection)
      if (!checked) return { reason: 'unavailable' }
      // `az devops` nimmt zuerst die Anmeldung von `az login`, mit der es ein Projekt lesen kann, erst dann ein Token.
      // Nur wenn sie das hier kann, ist das Konto von `az rest` auch das, mit dem es liest und schreibt.
      const [account, usable] = await Promise.all([
        rest(checked.organization, 'connectionData?api-version=7.1-preview', answers.accountAnswer, signal),
        rest(checked.organization, 'projects?api-version=7.1&$top=1', answers.anyProjectAnswer, signal)
      ])
      return 'reason' in usable ? usable : account
    }
  }
}
