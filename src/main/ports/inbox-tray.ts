import type { Disposable } from './disposable'

export interface InboxTrayActions {
  open(): void
  emergency(): Promise<boolean>
  quit(): void
}
export interface InboxTrayState {
  roots: number
  running: number
  paused: number
}
export type InboxTray = (
  actions: InboxTrayActions
) => (Disposable & { update(state: InboxTrayState): void }) | undefined
