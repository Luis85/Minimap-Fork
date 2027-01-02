/**
 * `spawnGit` außerhalb des Hauptthreads (remote-control/350): Beim Öffnen eines Projekts mit vielen Worktrees starten
 * Hunderte Git-Prozesse, und jeder Start hielte sonst Fenster und Handy an. Der Worker startet mit dem ersten Aufruf.
 */
import { Worker } from 'node:worker_threads'
import workerPath from './git-worker?modulePath'
import type { GitRun } from '../../ports/git-cli'
import { spawnGit } from './git-launch'
import type { GitThreadData, GitThreadReply, GitThreadRequest } from './git-worker'

/** Was der Starter vom Thread braucht; im Test ein Ersatz im selben Prozess. */
interface GitThread {
  postMessage(request: GitThreadRequest): void
  on(event: 'message', listener: (reply: GitThreadReply) => void): unknown
  on(event: 'error' | 'exit', listener: () => void): unknown
}

/** Ohne gebaute Worker-Datei (Kommandozeile als eine Datei, Tests) keiner. */
function startWorker(): GitThread | undefined {
  if (!workerPath) return undefined
  const data: GitThreadData = { thread: 'git' }
  const worker = new Worker(workerPath, { workerData: data })
  // Ein ruhender Worker hält das Ende der App nicht auf.
  worker.unref()
  return worker
}

/**
 * Ein `spawnGit`, das im Worker startet. Gibt es keinen oder endete er unerwartet, startet Git wieder direkt; was dabei
 * offen war, gilt als gescheitert.
 */
export function gitThread(start: () => GitThread | undefined = startWorker): typeof spawnGit {
  let thread: GitThread | undefined
  let asked = false
  let nextId = 0
  const pending = new Map<number, (run: GitRun) => void>()

  function ended(): void {
    thread = undefined
    for (const answer of pending.values()) answer({ reason: 'failed' })
    pending.clear()
  }

  function running(): GitThread | undefined {
    if (asked) return thread
    asked = true
    thread = start()
    thread?.on('message', ({ id, run }) => {
      const answer = pending.get(id)
      pending.delete(id)
      answer?.(run)
    })
    thread?.on('error', ended)
    thread?.on('exit', ended)
    return thread
  }

  return (file, args, { signal, ...options }) => {
    const worker = running()
    if (!worker) return spawnGit(file, args, { ...options, signal })
    if (signal?.aborted) return Promise.resolve({ reason: 'failed' })
    return new Promise((resolve) => {
      const id = ++nextId
      const cancel = (): void => worker.postMessage({ id, cancel: true })
      signal?.addEventListener('abort', cancel, { once: true })
      pending.set(id, (run) => {
        signal?.removeEventListener('abort', cancel)
        resolve(run)
      })
      worker.postMessage({ id, file, args: [...args], options })
    })
  }
}
