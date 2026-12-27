/**
 * Enthält eine Datei Zugangsdaten (agenten-zugriff/73, E331, E360)? Die eine Entscheidung dafür: Sie fragt die Liste des
 * Nutzers nach dem genannten und nach dem wirklichen Pfad und sieht nach, was am Pfad allein nicht steht: ob ein Ordner
 * darauf selbst ein Projekt ist und ob ein ganzer Ordner etwas aus einem Pfad der Liste enthält.
 */
import { isOwner } from '../../shared/agent-api/caller'
import type { CredentialFiles } from '../../shared/credential-files'
import { credentialList, type CredentialList, type MeasuredFrom } from '../../shared/credential-list'
import type { DataFolder, PathCaller } from '../ports/data-folder'
import type { RealPlaces } from '../ports/real-places'

/** Ein voller Pfad: an der Wurzel, auf einem Laufwerk oder im Netz. */
const ABSOLUTE = /^(?:[/\\]|[a-z]:)/i

type Options = NonNullable<Parameters<DataFolder['credentials']>[2]>

export function credentialRule(
  places: Pick<RealPlaces, 'placeOf' | 'isCheckout' | 'holds'>,
  credentialFiles: () => CredentialFiles
): Pick<DataFolder, 'credentials' | 'credentialNames'> {
  /** Die Antwort für einen Pfad ab `projects`, mit Nachsehen auf der Festplatte, wo er es allein nicht sagt. */
  async function isListedAt(list: CredentialList, path: string, projects: readonly string[], tree: boolean) {
    const known = new Map(
      await Promise.all(
        list.asked(path, projects).map(async (folder) => [folder, await places.isCheckout(folder)] as const)
      )
    )
    const from: MeasuredFrom = { projects, isOwnProject: (folder) => known.get(folder) }
    if (list.isListed(path, from)) return true
    if (!tree) return false
    return (await Promise.all(list.below(path, from).map((names) => places.holds(path, names)))).includes(true)
  }

  async function credentials(path: string, caller: PathCaller, options: Options = {}): Promise<boolean> {
    if (isOwner(caller)) return false
    const list = credentialList(credentialFiles())
    if (!list.hasPaths && list.isListed(path)) return true
    const { follow = true, tree = false } = options
    const projects = list.hasPaths ? (options.projects ?? []) : []
    const [place, ...roots] = await Promise.all([
      places.placeOf(path, { follow }),
      ...projects.map((project) => places.placeOf(project))
    ])
    const from = [...projects, ...roots.flatMap((root) => (root ? [root.path] : []))]
    // Der genannte Pfad zählt auch: Ein Verweis `.env` auf eine Datei mit anderem Namen ist zu.
    if (!place?.held && (await isListedAt(list, path, from, tree))) return true
    return place !== undefined && place.path !== path && isListedAt(list, place.path, from, tree)
  }

  return {
    credentials,
    credentialNames(caller, from) {
      if (isOwner(caller)) return () => false
      const list = credentialList(credentialFiles())
      if (!from) return (path) => list.isListed(path)
      const measured: MeasuredFrom = { projects: from.projects, isOwnProject: () => false }
      return (path) => list.isListed(ABSOLUTE.test(path) ? path : `${from.folder}/${path}`, measured)
    }
  }
}
