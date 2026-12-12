import type { AbsolutePath } from '../../shared/brands'
import type { OpenInboxJournal } from './inbox-journal'

export type InboxFile = (...parts: string[]) => AbsolutePath
export type InboxIdentity = { ephemeral?: boolean; publicKey: string; sign: (challenge: string) => string }
export type InboxPeer = { ephemeral?: boolean; connectionId: string; principalId: string }
export type InboxHandler = (peer: InboxPeer, request: unknown) => Promise<unknown>
export type InboxConnection = { request: (input: unknown) => Promise<unknown>; close: () => void }
export type InboxFailure = { reason: 'unavailable' | 'busy' | 'conflict' | 'unauthorized' }
export type InboxResult<T> = { value: T } | InboxFailure
export type InboxLease = {
  owner: boolean
  connect: (identity?: InboxIdentity) => Promise<InboxResult<InboxConnection>>
  dispose: () => Promise<void>
}

export interface InboxHost {
  canonical(path: string): Promise<AbsolutePath | undefined>
  bind(context: AbsolutePath, root: AbsolutePath, git: boolean, confirmed: boolean): Promise<InboxResult<string>>
  elect(id: string, receive: InboxHandler): Promise<InboxResult<InboxLease>>
  journal(kind: 'delivery' | 'publication' | 'checkpoint' | 'claims'): OpenInboxJournal
}
