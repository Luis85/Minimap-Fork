/**
 * Die Seiten eines Projekts für den Kern (Fähigkeit `agent-pages`, remote-control/143): dieselben Seiten aus demselben
 * Speicher wie im Rahmen, dazu die Wahl, ob Läufe dieses Projekts welche anlegen dürfen.
 */
import type { ImplOf } from '../../../../shared/capabilities'
import type { PageAccess, PageGlance, PageRemains } from '../../../../shared/capabilities/agent-pages'
import type { AbsolutePath } from '../../../../shared/brands'
import type { Interaction } from '../../../../shared/interactions/interaction'
import { quickFrameOf } from '../../../../shared/interactions/quick/read'
import { pageOf } from '../../../../shared/interactions/custom-page'
import { withGuestSdk } from '../../../../shared/interactions/guest-bridge'
import { PACKAGE_FILE_BYTES, packageFileAt } from '../../../../shared/interactions/guest-package'
import type { InteractionAccess, PageRetentionControl, StoredController } from '../../../interaction-mcp'
import type { FrozenFiles } from '../../../ports/interaction-packages'
import type { GonePage } from '../../../ports/interaction-store'

type Pages = ImplOf<'agent-pages', 'main'>

/** `frozen`: die eingefrorenen Stände; ohne sie zeigt das Handy keine eigene Seite. */
export function agentPagesOf(
  {
    controller,
    retention
  }: {
    controller: Pick<StoredController, 'interactionsOf' | 'versionTimes' | 'goneOf'>
    retention: Pick<PageRetentionControl, 'current'>
  },
  access: InteractionAccess,
  frozen?: FrozenFiles
): Pages {
  const found = (root: string, id: string) => controller.interactionsOf(root).find((one) => one.id === id)
  /** Die Seite zum Ansehen in ihrer jetzigen Fassung, wenn es deren Stand gibt; eine Frage beantwortet der Rechner. */
  async function drawnOf(interaction: Interaction) {
    const page = interaction.purpose === 'report' ? pageOf(interaction) : undefined
    const { id, version } = interaction
    if (!page || !(await frozen?.has(id, version))) return undefined
    return { version, entry: page.entry as string }
  }
  const accessOf = (root: string): PageAccess => {
    const { available, active, choice } = access.state(root)
    if (!available) return 'off'
    return active ? 'on' : choice === 'off' ? 'off' : 'ask'
  }
  function glanceOf(interaction: Interaction): PageGlance {
    const { id, title, content, purpose, owner, version } = interaction
    const stored = controller.versionTimes(interaction)
    const heading = title ?? content['title']
    return {
      id,
      title: typeof heading === 'string' ? heading : '',
      purpose,
      session: owner.sessionId,
      // Der Speicher behält nicht jede Fassung; ist die erste weg, zählt die älteste, die noch da ist.
      createdAt: stored[0]?.savedAt ?? 0,
      changedAt: stored.at(-1)?.savedAt ?? 0,
      revised: version > 1,
      savedAt: stored.filter(({ restoredFrom }) => restoredFrom === undefined).map(({ savedAt }) => savedAt)
    }
  }
  const remainsOf = ({ id, purpose, sessionId, savedAt }: GonePage): PageRemains => ({
    ...{ id, purpose, savedAt },
    session: sessionId,
    createdAt: savedAt[0] ?? 0
  })
  return {
    list: async ({ root }) => ({
      value: {
        access: accessOf(root),
        pages: controller.interactionsOf(root).map(glanceOf),
        gone: controller.goneOf(root).map(remainsOf),
        retention: retention.current()
      }
    }),
    async read({ root, id }) {
      const interaction = found(root, id)
      if (!interaction) return { reason: 'missing' }
      const report = quickFrameOf(interaction.content)?.report
      const folder = (interaction.owner.workdir as AbsolutePath | undefined) ?? root
      const drawn = await drawnOf(interaction)
      return { value: { page: glanceOf(interaction), folder, ...(report && { report }), ...(drawn && { drawn }) } }
    },
    async file({ root, id, version, file }) {
      const interaction = found(root, id)
      const asked = packageFileAt(file)
      if (!frozen || !asked || interaction?.purpose !== 'report' || !pageOf(interaction)) return { reason: 'missing' }
      const data = await frozen.read(id, version, asked.entry, PACKAGE_FILE_BYTES)
      if ('reason' in data) return { reason: 'missing' }
      const { type } = asked
      // Wie am Rechner: Die Seite darf `minimap` aufrufen, hier antwortet darauf niemand.
      if (type.startsWith('text/html'))
        return { value: { data: new TextEncoder().encode(withGuestSdk(new TextDecoder().decode(data))), type } }
      return { value: { data, type } }
    },
    async allow({ root, on }) {
      const saved = access.choose(root, on ? 'on' : 'off')
      return 'reason' in saved ? saved : { value: { access: accessOf(root) } }
    }
  }
}
