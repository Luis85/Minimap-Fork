/**
 * Ein Auftrag mit Kennung, bis feststeht, wie er ausging (remote-control/54): Solange der Rechner daran arbeitet oder die
 * Verbindung abriss, geht nur die Kennung noch einmal hinaus. Erst wenn er sie nicht kennt, der ganze Auftrag.
 */
import * as v from 'valibot'
import { remotePaths } from '../../../../shared/remote'
import { startProgress, type StartProgress } from '../../../../shared/remote/start-steps'
import type { Answer } from './client'
import type { Send } from './sessions'

/** Pause nach einem Abriss. */
const AGAIN_MS = 2_000

const pause = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, AGAIN_MS))

const progressJson = v.pipe(v.string(), v.parseJson(), startProgress)

/**
 * `tries`: So oft geht es nach einem Abriss weiter; danach bleibt offen, ob der Auftrag ankam. `onProgress` erfährt die
 * Schritte eines Starts, wenn der Rechner sie nennt.
 */
export async function settled(
  send: Send,
  path: string,
  order: { request: string },
  tries = 0,
  onProgress?: (progress: StartProgress) => void
): Promise<Answer> {
  let seen: StartProgress['running'] | undefined
  let left = tries
  let answer = await send(path, order)
  for (;;) {
    if ('reason' in answer) {
      if (left <= 0) return answer
      left -= 1
      await pause()
    } else if (answer.status !== 202) return answer
    else {
      const progress = v.safeParse(progressJson, answer.text)
      seen = progress.success ? progress.output.running : undefined
      if (progress.success) onProgress?.(progress.output)
    }
    // Mit dem gezeigten Schritt antwortet der Rechner, sobald der nächste beginnt.
    answer = await send(remotePaths.outcome, { request: order.request, ...(seen && { seen }) })
    if ('status' in answer && answer.status === 404) answer = await send(path, order)
  }
}
