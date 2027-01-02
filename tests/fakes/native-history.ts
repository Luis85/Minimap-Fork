/**
 * Der Speicher der Chats über denselben Dateien im Speicher wie der Rest der App-Daten: Was ein Test dort scheitern lässt,
 * scheitert auch hier (`data.read`, `data.update`).
 */
import { createHash } from 'node:crypto'
import type { AppData, AppFile } from '@src/main/ports/app-data'
import { APP_FILES } from '@src/main/ports/app-data'
import type { ChatFiles } from '@src/main/ports/chat-files'
import type { Logger } from '@src/main/ports/logger'
import { chatHistory } from '@src/main/adapters/app-data/chat-history'
import { withoutChats } from '@src/main/adapters/app-data/old-chats'

type Data = Pick<AppData, 'read' | 'update'>
const hashOf = (text: string): string => createHash('sha256').update(text).digest('hex')
const FOLDER = 'native-chats/'
const NAMES = 'native-chats' as AppFile
const at = (name: string) => (FOLDER + name) as AppFile

/** Die Dateien aller Chats als ein Text, um nach etwas zu suchen, das nicht darin stehen darf. */
export function savedChats(data: Pick<AppData, 'read'>): string {
  const files = memoryChatFiles({ read: data.read, update: () => ({ ok: false, reason: 'io' }) })
  const names = files.names()
  if ('reason' in names) throw Error(names.reason)
  const texts = names.value.map((name) => {
    const read = files.read(name)
    return 'value' in read ? read.value : read.reason
  })
  return texts.join('\n')
}

export function memoryChatFiles(data: Data): ChatFiles {
  const failed = { reason: 'storage' } as const
  const names = (): string[] | undefined => {
    const read = data.read(NAMES)
    return read.ok ? Object.keys(read.value ?? {}) : undefined
  }
  const write: ChatFiles['write'] = (name, text) => {
    const isKnown = names()?.includes(name)
    if (!data.update(at(name), () => ({ text })).ok) return failed
    if (isKnown) return { value: true }
    return data.update(NAMES, (value) => ({ ...(value as object | undefined), [name]: true })).ok
      ? { value: true }
      : failed
  }
  // Ein Stempel wie im Betrieb: Er ändert sich mit dem Inhalt und verrät nichts davon.
  const stamp = () =>
    hashOf(JSON.stringify([APP_FILES.nativeSessions, APP_FILES.nativeSessionsTail].map((file) => data.read(file))))
  return {
    names() {
      const found = names()
      return found ? { value: found } : failed
    },
    read(name) {
      const read = data.read(at(name))
      if (!read.ok) return failed
      return { value: names()?.includes(name) ? (read.value?.['text'] as string) : undefined }
    },
    write,
    append(name, text) {
      const before = data.read(at(name))
      return before.ok ? write(name, `${String(before.value?.['text'])}${text}`) : failed
    },
    async writeLater(name, parts, wanted) {
      let text = ''
      for await (const part of parts) text += part
      if (!wanted()) return { value: false }
      return write(name, text)
    },
    remove(name) {
      const isGone = data.update(NAMES, (value) => {
        const { [name]: _gone, ...rest } = (value ?? {}) as Record<string, unknown>
        return rest
      }).ok
      return isGone && data.update(at(name), () => ({ text: '' })).ok ? { value: true } : failed
    },
    setAside(name, aside) {
      const read = this.read(name)
      if ('reason' in read || read.value === undefined) return failed
      const kept = write(aside, read.value)
      return 'reason' in kept ? kept : this.remove(name)
    },
    old: {
      stamp: () => {
        const read = data.read(APP_FILES.nativeSessions)
        return { value: read.ok && read.value === undefined ? '' : stamp() }
      },
      async drop(ids) {
        const [whole, tail] = [data.read(APP_FILES.nativeSessions), data.read(APP_FILES.nativeSessionsTail)]
        const next = whole.ok ? withoutChats(whole.value, tail.ok ? tail.value : undefined, ids) : undefined
        if (!next || !data.update(APP_FILES.nativeSessions, () => next.whole).ok) return failed
        const { tail: end } = next
        if (end) data.update(APP_FILES.nativeSessionsTail, () => end)
        return { value: stamp() }
      }
    }
  }
}

export const memoryHistory = (data: Data, log?: Pick<Logger, 'error'>, options?: Parameters<typeof chatHistory>[3]) =>
  chatHistory(data, memoryChatFiles(data), log, options)
