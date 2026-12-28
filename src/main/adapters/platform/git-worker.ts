/**
 * Der Arbeits-Thread, in dem Git-Prozesse starten (remote-control/350): Ein Start kopiert die Speichertabellen des
 * ganzen Prozesses und hält seinen Thread dafür an, bei einer großen App je rund zehn Millisekunden. Er hält nur, was gerade läuft.
 */
import { parentPort, workerData } from 'node:worker_threads'
import type { GitRun } from '../../ports/git-cli'
import { spawnGit } from './git-launch'

/** Woran der Worker erkennt, dass er dieser ist; ein fremder Thread, der das Modul nur lädt, hört auf nichts. */
export interface GitThreadData {
  thread: 'git'
}
export type GitThreadRequest =
  | { id: number; file: string; args: string[]; options: Omit<Parameters<typeof spawnGit>[2], 'signal'> }
  | { id: number; cancel: true }
export interface GitThreadReply {
  id: number
  run: GitRun
}

/** Beantwortet Anfragen; `cancel` bricht den Start mit derselben Nummer ab. */
export function gitHandler(reply: (answer: GitThreadReply) => void): (request: GitThreadRequest) => void {
  const running = new Map<number, AbortController>()
  return (request) => {
    const { id } = request
    if ('cancel' in request) return running.get(id)?.abort()
    const controller = new AbortController()
    running.set(id, controller)
    void spawnGit(request.file, request.args, { ...request.options, signal: controller.signal }).then((run) => {
      running.delete(id)
      reply({ id, run })
    })
  }
}

const port = parentPort
if (port && (workerData as GitThreadData | null)?.thread === 'git')
  port.on(
    'message',
    gitHandler((answer) => port.postMessage(answer))
  )
