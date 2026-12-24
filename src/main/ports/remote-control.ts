import type { RemoteAction, RemoteDetails, RemoteHistory, RemoteRow, RemoteView } from '../../shared/remote'

export interface RemoteChat {
  id: string
  current(): boolean
  list(): Promise<RemoteRow[]>
  read(id: string): Promise<RemoteView | undefined>
  /** Der Verlauf vor dem Eintrag `before`, für Sessions, die das Handy nur liest. */
  earlier?(id: string, before: number): Promise<RemoteHistory | undefined>
  send(id: string, prompt: string, sequence: number, authorized?: () => boolean): Promise<boolean>
  act?(input: RemoteAction, authorized: () => boolean): Promise<boolean>
  watch?(id: string, changed: () => void): { dispose(): void }
}
export interface RemoteShare {
  url: string
  code: string
  remembered(): boolean
  details?(): RemoteDetails
  invite?(): void
  manage?(id: string, control?: boolean): Promise<void>
  forget(): Promise<void>
  dispose(): void
}

export type RemoteControl = (chat: RemoteChat) => Promise<RemoteShare | { reason: 'certificate' | 'network' }>
