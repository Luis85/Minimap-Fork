/** Die Dateien der Chats in einem echten Ordner; der alte Bestand ändert sich im selben Prozess statt in einem Thread. */
import { join } from 'node:path'
import { nodeChatFiles } from '@src/main/adapters/app-data/chat-files'
import { dropOldChats } from '@src/main/adapters/app-data/old-chats'

export const oldFilesIn = (folder: string) => ({
  whole: join(folder, 'native-sessions.json'),
  tail: join(folder, 'native-sessions-tail.json')
})
export const chatFilesIn = (folder: string) =>
  nodeChatFiles(
    { folder: join(folder, 'native-chats'), old: oldFilesIn(folder) },
    process.platform === 'win32',
    async (job) => dropOldChats(job)
  )
