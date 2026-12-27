/**
 * Die Seiten eines Projekts für den Kern (Fähigkeit `agent-pages`, remote-control/143): dieselben Seiten aus demselben
 * Speicher wie im Rahmen, dazu die Wahl, ob Läufe dieses Projekts welche anlegen dürfen.
 */
import type { ImplOf } from '../../../../shared/capabilities'
import type { PageAccess, PageGlance } from '../../../../shared/capabilities/agent-pages'
import type { AbsolutePath } from '../../../../shared/brands'
import type { Interaction } from '../../../../shared/interactions/interaction'
import { quickFrameOf } from '../../../../shared/interactions/quick/read'
import type { InteractionAccess, StoredController } from '../../../interaction-mcp'

type Pages = ImplOf<'agent-pages', 'main'>

export function agentPagesOf(
  controller: Pick<StoredController, 'interactionsOf' | 'versions'>,
  access: InteractionAccess
): Pages {
  const accessOf = (root: string): PageAccess => {
    const { available, active, choice } = access.state(root)
    if (!available) return 'off'
    return active ? 'on' : choice === 'off' ? 'off' : 'ask'
  }
  function glanceOf(interaction: Interaction): PageGlance {
    const { id, title, content, purpose, owner, version } = interaction
    const stored = controller.versions(id)
    const heading = title ?? content['title']
    return {
      id,
      title: typeof heading === 'string' ? heading : '',
      purpose,
      session: owner.sessionId,
      // Der Speicher behält nicht jede Fassung; ist die erste weg, zählt die älteste, die noch da ist.
      createdAt: stored[0]?.savedAt ?? 0,
      changedAt: stored.at(-1)?.savedAt ?? 0,
      revised: version > 1
    }
  }
  return {
    list: async ({ root }) => ({
      value: { access: accessOf(root), pages: controller.interactionsOf(root).map(glanceOf) }
    }),
    async read({ root, id }) {
      const found = controller.interactionsOf(root).find((one) => one.id === id)
      if (!found) return { reason: 'missing' }
      const report = quickFrameOf(found.content)?.report
      const folder = (found.owner.workdir as AbsolutePath | undefined) ?? root
      return { value: { page: glanceOf(found), folder, ...(report && { report }) } }
    },
    async allow({ root, on }) {
      const saved = access.choose(root, on ? 'on' : 'off')
      return 'reason' in saved ? saved : { value: { access: accessOf(root) } }
    }
  }
}
