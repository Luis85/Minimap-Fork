import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../shared/brands'
import type { IgnoreChatResult } from '../../shared/agent-inbox/chat-writes'
import type { EnvironmentFiles } from '../ports/environment-files'

const ignoreLine = '/.minimap/chats/'
const ignoreFile = childEntry(ROOT_ENTRY, '.gitignore')
const maxBytes = 65536
const outside = { reason: 'outside' } as const
export function inboxIgnore(files: Pick<EnvironmentFiles, 'readText' | 'kind' | 'update'>) {
  return {
    async ignoreOffered(root: AbsolutePath): Promise<boolean> {
      const current = await files.readText(root, ignoreFile, { maxBytes })
      return 'reason' in current ? current.reason === 'missing' : !hasIgnoreLine(current.text)
    },
    async ignore(root: AbsolutePath): Promise<IgnoreChatResult> {
      const kind = await files.kind(root, ignoreFile, { follow: false })
      if (kind !== 'file' && (typeof kind === 'string' || kind.reason !== 'missing')) return outside
      const result = await files.update(
        root,
        ignoreFile,
        (text) => {
          if (hasIgnoreLine(text ?? '')) return undefined
          const eol = text?.includes('\r\n') ? '\r\n' : '\n'
          const prefix = text && !text.endsWith('\n') ? text + eol : (text ?? '')
          return prefix + ignoreLine + eol
        },
        { create: true }
      )
      return 'reason' in result ? result : { ok: true }
    }
  }
}

function hasIgnoreLine(text: string): boolean {
  return text.split(/\r?\n/).some((line) => [ignoreLine, '.minimap/chats/'].includes(line.trim()))
}
