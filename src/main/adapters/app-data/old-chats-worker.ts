/** Nimmt gelöschte Chats aus dem alten Bestand, in einem eigenen Thread (`old-chats.ts`). */
import { parentPort, workerData } from 'node:worker_threads'
import { dropOldChats, type OldChatsJob } from './old-chats'

parentPort?.postMessage(dropOldChats(workerData as OldChatsJob))
