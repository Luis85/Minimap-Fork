import { Worker } from 'node:worker_threads'
import workerPath from './old-chats-worker?modulePath'
import type { OldChatsJob } from './old-chats'

/** Der alte Bestand ist groß: Lesen und Schreiben dauern Sekunden und laufen darum in einem eigenen Thread. */
export function dropOldChatsApart(job: OldChatsJob): Promise<boolean> {
  return new Promise((resolve) => {
    const worker = new Worker(workerPath, { workerData: job })
    worker.unref()
    worker.once('message', (done: boolean) => resolve(done))
    worker.once('error', () => resolve(false))
    worker.once('exit', () => resolve(false))
  })
}
