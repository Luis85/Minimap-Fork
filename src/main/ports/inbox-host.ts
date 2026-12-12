import type { Refused } from '../../shared/file-problem'
import type { AbsolutePath } from '../../shared/brands'
import type { JournalRefusal, OpenInboxJournal } from './inbox-journal'

export type InboxFile = (...parts: string[]) => AbsolutePath
export type InboxIdentity = {
  managed?: boolean
  ephemeral?: boolean
  publicKey: string
  sign: (challenge: string) => string
}
export type InboxPeer = {
  signal?: AbortSignal
  managed?: boolean
  ephemeral?: boolean
  connectionId: string
  principalId: string
}
export type InboxHandler = (peer: InboxPeer, request: unknown) => Promise<unknown>
export type InboxConnection = { request: (input: unknown) => Promise<unknown>; close: () => void }
type InboxFailure = 'unavailable' | 'busy' | 'conflict' | 'unauthorized'
export type InboxResult<T> = { value: T } | Refused<InboxFailure>
export type InboxLease = {
  readonly owner: boolean
  stale?: () => Promise<boolean>
  connect: (identity?: InboxIdentity) => Promise<InboxResult<InboxConnection>>
  dispose: () => Promise<void>
}

export type InboxElection = { desktop: boolean; drain: () => Promise<void> }
export type JournalKind = 'delivery' | 'publication' | 'checkpoint' | 'claims'
export interface InboxHost {
  inspectJournal?(kind: JournalKind, root: AbsolutePath): Promise<{ value: string[] } | JournalRefusal>
  issueTurn?: IssueInboxTurn
  canonical(path: string): Promise<AbsolutePath | undefined>
  bind(context: AbsolutePath, root: AbsolutePath, git: boolean, confirmed: boolean): Promise<InboxResult<string>>
  elect(id: string, receive: InboxHandler, policy?: InboxElection): Promise<InboxResult<InboxLease>>
  journal(kind: JournalKind): OpenInboxJournal
}

export type IssueInboxTurn = (
  inboxId: string,
  until: number
) => Promise<
  InboxResult<{
    handle: string
    principalId: string
    revoke: () => Promise<void>
  }>
>
