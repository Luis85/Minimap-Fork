/** Die REST-Aufrufe für Rückmeldungen. Nach dem Schreibversuch zählt nur eine eindeutige Antwort. */
import * as v from 'valibot'
import { FEEDBACK_REPOSITORY, type FeedbackPost } from '../../../shared/feedback'
import type { FeedbackFailure } from '../../ports/feedback-github'
import { cliFailure, failureReason, runGh, type GhProgram } from './command'
import { parseFeedbackResponse } from './feedback-response'

const api = ['api', '--hostname', 'github.com', '-X']
export const issuesPath = `repos/${FEEDBACK_REPOSITORY}/issues`
const json = v.pipe(v.string(), v.parseJson())

type Failure = v.InferOutput<typeof cliFailure>
const apiError = v.pipe(
  json,
  v.strictObject({
    message: v.pipe(v.string(), v.nonEmpty()),
    documentation_url: v.optional(v.pipe(v.string(), v.url())),
    status: v.optional(v.string()),
    errors: v.optional(v.array(v.unknown()))
  })
)

const rateLimit = /\brate limit\b|\btoo many requests\b/i

function confirmsRejection(stdout: string, stderr: string, status: string | undefined) {
  if (!stdout) return true
  const body = v.safeParse(apiError, stdout)
  if (!body.success) return false
  if (body.output.status !== undefined) return body.output.status === status
  // Bei einer Anfragegrenze nennt GitHub den HTTP-Status teils nur im Kopf der Antwort.
  return (
    (status === '403' || status === '429') &&
    !body.output.errors &&
    rateLimit.test(stderr) &&
    rateLimit.test(body.output.message)
  )
}

/** Stdout darf nur leer sein oder denselben API-Fehler wie stderr belegen. */
function rejection({ code, stdout, stderr, killed }: Failure): FeedbackFailure | undefined {
  if (killed || /\bHTTP 5\d{2}\b/.test(stderr)) return
  if (code === 4 && !stdout) return 'signed-out'
  if (code !== 1) return
  const status = /\bHTTP (\d{3})\b/.exec(stderr)?.[1]
  if (!confirmsRejection(stdout, stderr, status)) return
  if (status === '401') return 'signed-out'
  if (status === '429' || (status === '403' && rateLimit.test(stderr))) return 'rate-limit'
  if (status === '403' || status === '404' || status === '410') return 'forbidden'
  if (status === '400' || status === '422') return 'unavailable'
  return
}

// Die Leseanfrage kann den vermuteten Grund nennen. Beim Schreiben bleibt der Ausgang dann offen.
type Outcome =
  | { value: unknown; at?: number }
  | { reason: FeedbackFailure }
  | { uncertain: FeedbackFailure }
  | { overflow: true }

function failure(error: unknown): Outcome {
  const parsed = v.safeParse(cliFailure, error)
  if (!parsed.success) return { uncertain: 'unavailable' }
  if (parsed.output.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') return { overflow: true }
  if (parsed.output.code === 'ENOENT') return { reason: 'gh-missing' }
  const reason = rejection(parsed.output)
  if (reason) return { reason }
  // Mit --include enthält stdout zusätzlich Kopfzeilen. Beim Lesen genügt der Hinweis
  // von gh auf HTTP 429, beim Schreiben belegt er allein weiterhin keine Ablehnung.
  if (/\bHTTP 429\b/.test(parsed.output.stderr)) return { uncertain: 'rate-limit' }
  return { uncertain: failureReason(parsed.output) }
}

export function feedbackRequests(program?: GhProgram) {
  async function request(args: string[], signal?: AbortSignal, input?: string): Promise<Outcome> {
    if (signal?.aborted) return { reason: 'unavailable' }
    try {
      const stdout = await runGh([...api, ...args], signal, program, input, 'strict-utf8')
      if (stdout === undefined) return { reason: 'gh-missing' }
      // Nach einem vollständig beantworteten POST bleibt der Beleg auch beim Schließen gültig.
      if (signal?.aborted && input === undefined) return { uncertain: 'unavailable' }
      return parseFeedbackResponse(stdout, args.includes('--include')) ?? { uncertain: 'unavailable' }
    } catch (error) {
      return signal?.aborted ? { uncertain: 'unavailable' } : failure(error)
    }
  }

  return {
    async user(include: boolean, signal?: AbortSignal) {
      const reply = await request(include ? ['GET', 'user', '--include'] : ['GET', 'user'], signal)
      if ('overflow' in reply) return { reason: 'unavailable' } as const
      return 'uncertain' in reply ? { reason: reply.uncertain } : reply
    },
    async page(path: string, signal: AbortSignal) {
      const reply = await request(['GET', path, '--include'], signal)
      if ('overflow' in reply) return { reason: 'page-too-large' } as const
      return 'uncertain' in reply ? { reason: reply.uncertain } : reply
    },
    async send({ title, body }: FeedbackPost, signal?: AbortSignal) {
      const reply = await request(['POST', issuesPath, '--input', '-'], signal, JSON.stringify({ title, body }))
      return 'uncertain' in reply || 'overflow' in reply ? ({ reason: 'unclear' } as const) : reply
    }
  }
}
