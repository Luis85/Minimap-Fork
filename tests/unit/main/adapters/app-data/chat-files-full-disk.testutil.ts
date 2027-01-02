/** Der Prozess, dem `chat-files-full-disk.platform.test.ts` das Schreiben großer Dateien verbietet. */
import { chatFilesIn } from './chat-files.testutil'

/** Schreibt eine große Datei im Hintergrund und nennt, was dabei herauskam. */
export async function writeBig(folder: string, size: number): Promise<void> {
  async function* parts(): AsyncGenerator<string> {
    yield 'ü'.repeat(size / 2)
  }
  const saved = await chatFilesIn(folder).writeLater('chat.json', parts(), () => true)
  process.stdout.write(JSON.stringify(saved))
}
