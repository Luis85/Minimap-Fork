/** Die REST-Aufrufe für Rückmeldungen. Nach dem Schreibversuch zählt nur eine eindeutige Antwort. */
import * as v from 'valibot'
import { FEEDBACK_REPOSITORY, type FeedbackPost } from '../../../shared/feedback'
import type { FeedbackFailure, FeedbackReply } from '../../ports/feedback-github'
import { cliFailure, failureReason, runGh, type GhProgram } from './command'

const api = ['api', '--hostname', 'github.com', '-X']
export const issuesPath = `repos/${FEEDBACK_REPOSITORY}/issues`
const json = v.pipe(v.string(), v.parseJson())

type Failure = v.InferOutput<typeof cliFailure>

/** Eine Netzmeldung oder ein Serverfehler belegt bei einem POST keine Ablehnung. */
function rejection({ code, stderr, killed }: Failure): FeedbackFailure | undefined {
  if (killed || /\bHTTP 5\d{2}\b/.test(stderr)) return
  if (code === 4) return 'signed-out'
  if (code !== 1) return
  const status = /\bHTTP (\d{3})\b/.exec(stderr)?.[1]
  if (status === '401') return 'signed-out'
  if (status === '429' || (status === '403' && /rate limit/i.test(stderr))) return 'rate-limit'
  if (status === '403' || status === '404' || status === '410') return 'forbidden'
  if (status === '400' || status === '422') return 'unavailable'
  return
}

// Die Leseanfrage kann den vermuteten Grund nennen. Beim Schreiben bleibt der Ausgang dann offen.
type Outcome = FeedbackReply<unknown> | { uncertain: FeedbackFailure }

function failure(error: unknown): Outcome {
  const parsed = v.safeParse(cliFailure, error)
  if (!parsed.success) return { uncertain: 'unavailable' }
  if (parsed.output.code === 'ENOENT') return { reason: 'gh-missing' }
  const reason = rejection(parsed.output)
  return reason ? { reason } : { uncertain: failureReason(parsed.output) }
}

export function feedbackRequests(program?: GhProgram) {
  async function request(args: string[], signal?: AbortSignal, input?: string): Promise<Outcome> {
    if (signal?.aborted) return { reason: 'unavailable' }
    try {
      const stdout = await runGh([...api, ...args], signal, program, input, 'strict-utf8')
      if (stdout === undefined) return { reason: 'gh-missing' }
      const parsed = v.safeParse(json, stdout)
      return parsed.success ? { value: parsed.output } : { uncertain: 'unavailable' }
    } catch (error) {
      return signal?.aborted ? { uncertain: 'unavailable' } : failure(error)
    }
  }

  return {
    async read(path: string, signal?: AbortSignal): Promise<FeedbackReply<unknown>> {
      const reply = await request(['GET', path], signal)
      return 'uncertain' in reply ? { reason: reply.uncertain } : reply
    },
    async send({ title, body }: FeedbackPost, signal?: AbortSignal) {
      const reply = await request(['POST', issuesPath, '--input', '-'], signal, JSON.stringify({ title, body }))
      return 'uncertain' in reply ? ({ reason: 'unclear' } as const) : reply
    }
  }
}
