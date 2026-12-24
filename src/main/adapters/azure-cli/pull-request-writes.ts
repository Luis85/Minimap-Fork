/**
 * Der Port `AzurePullRequestWrites` über `az rest` (azure-devops/10): So schreibt das Konto, das `account` mit demselben
 * Befehl liest. Methode und Pfad stehen fest, die Adresse entsteht nur aus geprüften Namen und Zahlen. Freier Text steht
 * nur im Body, und der nur in einer privaten Datei: Auch ein Text, der mit `@` beginnt, bleibt so Text.
 */
import * as v from 'valibot'
import { checkedConnection, organizationUrl } from '../../../shared/azure-devops/connection'
import { isRepository } from '../../../shared/azure-devops/origin'
import type {
  AzurePullRequestRef,
  AzurePullRequestWrites,
  AzureWritten,
  AzureWrittenComment
} from '../../ports/azure-pull-request-writes'
import { writeRefusalOf } from './refusal'
import { API_VERSION, AZURE_DEVOPS_RESOURCE, parsedJson, type AzRunner } from './runner'

const number = v.pipe(v.number(), v.safeInteger(), v.minValue(1))
const comment = { id: number, content: v.string(), author: v.object({ id: v.string() }) }
const written = ({ content, author }: { content: string; author: { id: string } }): AzureWrittenComment => ({
  author: author.id,
  text: content
})
const threadAnswer = v.pipe(
  v.object({ id: number, comments: v.tuple([v.object(comment)]) }),
  v.transform(({ comments }) => written(comments[0]))
)
const replyAnswer = (parent: number) =>
  v.pipe(
    v.object({ ...comment, parentCommentId: v.literal(parent) }),
    v.transform((row) => written(row))
  )
const descriptionAnswer = (id: number) =>
  v.pipe(
    v.object({ pullRequestId: v.literal(id), description: v.nullish(v.string(), '') }),
    v.transform(({ description }) => description)
  )

/** Adresse des PRs; `undefined`, wenn ein Name oder eine Zahl die Regeln verletzt. */
function addressOf({ connection, repository, number: pr }: AzurePullRequestRef): string | undefined {
  const at = checkedConnection(connection)
  if (!at || !isRepository(repository) || !v.is(number, pr)) return undefined
  const path = [at.project, '_apis', 'git', 'repositories', repository, 'pullRequests', String(pr)]
  return [organizationUrl(at.organization), ...path.map(encodeURIComponent)].join('/')
}

export function azurePullRequestWrites(runner: AzRunner): AzurePullRequestWrites {
  async function write<S extends v.GenericSchema>(
    call: { method: 'post' | 'patch'; at: AzurePullRequestRef; path: string; body: object },
    answer: S,
    signal: AbortSignal
  ): Promise<AzureWritten<v.InferOutput<S>>> {
    const address = addressOf(call.at)
    if (!address) return { reason: 'unavailable' }
    const url = `--url=${address}${call.path}?api-version=${API_VERSION}`
    const args = ['rest', `--method=${call.method}`, `--resource=${AZURE_DEVOPS_RESOURCE}`, url]
    const run = await runner.withBody(call.body, (file) => runner.write([...args, `--body=@${file}`], signal))
    // Ohne die Datei lief nichts.
    if (!run) return { reason: 'unavailable' }
    if ('reason' in run) return { reason: run.started ? 'maybe-written' : run.reason }
    if (run.exitCode !== 0) return { reason: writeRefusalOf(run.stderr) }
    const value = v.safeParse(answer, parsedJson(run.stdout))
    return value.success ? { value: value.output } : { reason: 'maybe-written' }
  }

  return {
    comment(at, text, signal) {
      const body = { comments: [{ parentCommentId: 0, content: text, commentType: 1 }], status: 1 }
      return write({ method: 'post', at, path: '/threads', body }, threadAnswer, signal)
    },
    async reply(at, { thread, parent }, text, signal) {
      if (!v.is(number, thread) || !v.is(number, parent)) return { reason: 'unavailable' }
      const body = { content: text, parentCommentId: parent, commentType: 1 }
      return write({ method: 'post', at, path: `/threads/${thread}/comments`, body }, replyAnswer(parent), signal)
    },
    describe: (at, description, signal) =>
      write({ method: 'patch', at, path: '', body: { description } }, descriptionAnswer(at.number), signal)
  }
}
