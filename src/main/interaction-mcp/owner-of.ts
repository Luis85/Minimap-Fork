/** Wem eine Interaktion gehört: dem Lauf, der sie anlegt, mit Umgebung, Arbeitsordner und Session. */
import type { Owner } from '../../shared/interactions/interaction'
import type { InteractionCaller } from '../ports/interaction-controller'

export const ownerOf = ({ environmentId, workdir, principal, sessionId }: InteractionCaller): Owner => ({
  environmentId,
  ...(workdir !== undefined && { workdir }),
  principal,
  sessionId
})
