/** Die Dateien der Chats im Nutzerdatenordner (`ports/chat-files.ts`). */
import {
  appendFileSync,
  closeSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs'
import { open, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { ChatFiles } from '../../ports/chat-files'
import type { Logger } from '../../ports/logger'
import type { NativeReply } from '../../ports/native-agent-provider'
import { replaceWith } from './json-file'
import type { OldChatsJob } from './old-chats'

const DRAFT = '.neu'
/** Nur eigene Entwürfe: von einem Chat oder dem Stand. Anderes in dem Ordner fasst Minimap nicht an. */
const isOwnDraft = (name: string): boolean => /^(?:[a-f0-9]{40}\.|stand)[\w.]*\.neu$/.test(name)
const isMissing = (error: unknown): boolean => (error as NodeJS.ErrnoException).code === 'ENOENT'

/** Schreibt die Teile und wartet, bis sie auf der Platte liegen; wirft, wenn dort nicht alles ankam. */
async function writeParts(path: string, parts: AsyncIterable<string>): Promise<void> {
  const file = await open(path, 'w', 0o600)
  try {
    let size = 0
    for await (const part of parts) {
      // Nicht `write`: Auf einer fast vollen Platte schreibt es nur einen Teil und nennt das keinen Fehler.
      await file.writeFile(part)
      size += Buffer.byteLength(part)
    }
    await file.sync()
    if ((await file.stat()).size !== size) throw new Error('incomplete')
  } finally {
    await file.close()
  }
}

export function nodeChatFiles(
  { folder, old }: { folder: string; old: OldChatsJob['files'] },
  retryBusy: boolean,
  drop: (job: OldChatsJob) => Promise<boolean>,
  log?: Pick<Logger, 'error'>
): ChatFiles {
  function attempt<T>(event: string, work: () => T): NativeReply<T> {
    try {
      return { value: work() }
    } catch (error) {
      log?.error(event, error)
      return { reason: 'storage' }
    }
  }
  const pathOf = (name: string): string => join(folder, name)
  /** Entwürfe, an denen gerade geschrieben wird. */
  const underway = new Set<string>()
  /** Danach steht auch der neue Name auf der Platte. Unter Windows lässt sich ein Ordner dafür nicht öffnen. */
  function replace(draft: string, name: string): void {
    replaceWith(draft, pathOf(name), retryBusy)
    settleNames(folder)
  }
  function settleNames(place: string): void {
    if (retryBusy) return
    const opened = openSync(place, 'r')
    try {
      fsyncSync(opened)
    } finally {
      closeSync(opened)
    }
  }
  const stampAt = (path: string): string => {
    const found = statSync(path, { throwIfNoEntry: false })
    return found ? `${found.size}:${found.mtimeMs}` : ''
  }
  const stamp = (): NativeReply<string> =>
    attempt('native-chats.stamp', () => (stampAt(old.whole) ? `${stampAt(old.whole)}|${stampAt(old.tail)}` : ''))

  return {
    names: () =>
      attempt('native-chats.names', () => {
        try {
          const names = readdirSync(folder)
          // Ein Entwurf, dessen Schreiben ein Abbruch unterbrach, zählt nie.
          for (const name of names)
            if (isOwnDraft(name) && !underway.has(pathOf(name))) rmSync(pathOf(name), { force: true })
          return names.filter((name) => !name.endsWith(DRAFT))
        } catch (error) {
          if (isMissing(error)) return []
          throw error
        }
      }),
    read: (name) =>
      attempt('native-chats.read', () => {
        try {
          return readFileSync(pathOf(name), 'utf8')
        } catch (error) {
          if (isMissing(error)) return undefined
          throw error
        }
      }),
    write: (name, text) =>
      attempt('native-chats.write', () => {
        const draft = pathOf(name) + DRAFT
        try {
          // Beim ersten Mal muss auch der Name des Ordners selbst auf der Platte stehen.
          if (mkdirSync(folder, { recursive: true, mode: 0o700 })) settleNames(dirname(folder))
          writeFileSync(draft, text, { flush: true, mode: 0o600 })
          replace(draft, name)
        } catch (error) {
          rmSync(draft, { force: true })
          throw error
        }
        return true
      }),
    append: (name, text) =>
      attempt('native-chats.append', () => {
        appendFileSync(pathOf(name), text, { flush: true, mode: 0o600 })
        return true
      }),
    async writeLater(name, parts, wanted) {
      // Ein eigener Name: Daneben kann dieselbe Datei auch sofort geschrieben werden.
      const draft = `${pathOf(name)}.spaeter${DRAFT}`
      underway.add(draft)
      try {
        await writeParts(draft, parts)
        // Zwischen Frage und Ersetzen darf nichts anderes laufen.
        const isWanted = wanted()
        if (isWanted) replace(draft, name)
        else await rm(draft, { force: true })
        return { value: isWanted }
      } catch (error) {
        log?.error('native-chats.write-later', error)
        await rm(draft, { force: true }).catch(() => undefined)
        return { reason: 'storage' }
      } finally {
        underway.delete(draft)
      }
    },
    remove: (name) =>
      attempt('native-chats.remove', () => {
        rmSync(pathOf(name), { force: true })
        return true
      }),
    setAside: (name, aside) =>
      attempt('native-chats.set-aside', () => {
        replaceWith(pathOf(name), pathOf(aside), retryBusy)
        // Umbenannt ist sie schon. Geht das bei einem Stromausfall verloren, legt der nächste Start sie noch einmal beiseite.
        attempt('native-chats.settle', () => settleNames(folder))
        return true
      }),
    old: {
      stamp,
      async drop(ids) {
        if (!(await drop({ files: old, ids: [...ids], retryBusy }))) return { reason: 'storage' }
        return stamp()
      }
    }
  }
}
