/**
 * Der MCP-Prozess „studio“ (design-studio/24, S10, Spike 06 §3): hat selbst
 * keine Rechte und schreibt nichts. Beim Start verbindet er sich mit der Pipe
 * des Gateways, löst das Token einmal ein (mit `pid`, `ppid`, `cwd`) und löscht
 * es aus seiner Umgebung; danach reicht er jeden Werkzeugaufruf über diese
 * Verbindung weiter. Die Verbindung ist die Autorität, nicht die Eingabe.
 */
import type { Readable } from 'node:stream'
import * as v from 'valibot'
import { answerMcp, type StudioCall } from '../../../shared/studio/studio-mcp'
import {
  pipeReplySchema,
  STUDIO_PIPE_VARIABLE,
  STUDIO_TOKEN_VARIABLE,
  type PipeReply
} from '../../../shared/studio/studio-tool'
import type { StudioRefusal } from '../../../shared/studio/studio-refusal'
import { pipeClient, type PipeSend } from './pipe-client'

type Answer = { ok: true; result?: unknown } | { reason: StudioRefusal }

interface ServerIo {
  /** Die Umgebung des Prozesses; das Token wird daraus gelöscht. */
  env: Record<string, string | undefined>
  stdin: Readable
  write(text: string): void
  pid: number
  ppid: number
  cwd: string
}

/** Die Verbindung zum Gateway: Anfrage mit fortlaufender ID, Antwort zur ID; danach `gateway-gone`. */
function gatewayAt(address: string): Promise<PipeSend<Answer> | undefined> {
  return pipeClient<Answer>(
    address,
    (value) => {
      const read = v.safeParse(pipeReplySchema, value)
      const reply = read.success ? (read.output as PipeReply) : undefined
      if (reply?.id === null || reply === undefined) return undefined
      return { id: reply.id, answer: 'reason' in reply ? { reason: reply.reason } : { ok: true, result: reply.result } }
    },
    { reason: 'gateway-gone' }
  )
}

/** Liest JSON-RPC je Zeile von `stdin` und antwortet; endet mit `stdin`. */
export async function runStudioServer(io: ServerIo): Promise<void> {
  const address = io.env[STUDIO_PIPE_VARIABLE]
  const token = io.env[STUDIO_TOKEN_VARIABLE]
  delete io.env[STUDIO_TOKEN_VARIABLE]
  const send = address ? await gatewayAt(address) : undefined
  const redeemed: Promise<Answer> = !token
    ? Promise.resolve({ reason: 'no-token' })
    : !send
      ? Promise.resolve({ reason: 'gateway-unreachable' })
      : send({ op: 'redeem', token, pid: io.pid, ppid: io.ppid, cwd: io.cwd })
  const call: StudioCall = async (tool, input) => {
    const bound = await redeemed
    if ('reason' in bound) return bound
    return send!({ op: 'call', tool, input })
  }
  let buffer = ''
  const pending: Promise<void>[] = []
  io.stdin.setEncoding('utf8')
  io.stdin.on('data', (chunk: string) => {
    buffer += chunk
    for (let at = buffer.indexOf('\n'); at >= 0; at = buffer.indexOf('\n')) {
      const line = buffer.slice(0, at).trim()
      buffer = buffer.slice(at + 1)
      if (!line) continue
      pending.push(
        answerMcp(line, call).then((answer) => {
          if (answer) io.write(`${JSON.stringify(answer)}\n`)
        })
      )
    }
  })
  await new Promise<void>((done) => io.stdin.once('end', done).once('close', done))
  await Promise.all(pending)
  // Endet der Prozess, endet die Verbindung und mit ihr eine Prüftab-Freigabe (design-studio/20).
  send?.close()
}
