/**
 * Die Dateikopien je Gast (Ticket 10): Beim Öffnen eines Gastes kopiert `provide` die freigegebenen Dateien
 * seiner Frage (`FileGrants`) und merkt sich Ordner und Typen für das Schema der Gäste (`GuestCopies`). Endet
 * der Gast, enden seine Kopien. Eine Datei mit einer Endung, die das Schema nicht ausliefert, wird nicht gezeigt.
 */
import { grantedFileType } from '../../shared/interactions/guest-package'
import type { Interaction } from '../../shared/interactions/interaction'
import type { GuestCopies, InteractionFileCopies } from '../ports/interaction-packages'
import type { FileGrants } from './file-grants'

export function createGuestCopies(
  copies: Pick<InteractionFileCopies, 'read' | 'drop'>,
  grants: Pick<FileGrants, 'provide'>
): GuestCopies & { provide(interaction: Interaction, instance: string): Promise<void> } {
  const own = new Map<string, { root: string; types: ReadonlyMap<string, string> }>()
  return {
    async provide(interaction, instance) {
      const provided = await grants.provide(interaction, instance)
      if (!provided) return
      const types = new Map<string, string>()
      for (const file of provided.files) {
        const type = grantedFileType(file.path)
        if (type) types.set(file.id, type)
      }
      own.set(instance, { root: provided.root, types })
    },
    of: (instance) => own.get(instance),
    read: (root, fileId, limit) => copies.read(root, fileId, limit),
    released(instance) {
      own.delete(instance)
      void copies.drop(instance)
    }
  }
}
