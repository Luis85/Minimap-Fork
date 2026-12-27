/**
 * Einstieg der Fernsteuerung (Remote Control, docs/remote-control.md): was das Handy sieht und was der Rechner von ihm
 * annimmt. Den Weg dorthin baut `src/main/adapters/remote-control`, die Form der Daten steht in `src/shared/remote`.
 */
export type { AskForPages } from './agent-pages'
export type { LinkOwnChat } from './chat-links'
export { offerToAgents } from './agent-ways'
export { serveShare } from './serve-share'
export { remoteShares } from './shares'
export { startOwner } from './start-owner'
export type { AgentBranches, RemoteSources } from './sources'
export { openToAgents } from './wake-feed'
export type { AgentWakes } from './wake-subscribe'
export { chatWorktrees } from './worktrees'
