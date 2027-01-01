/**
 * Enthält eine Datei Zugangsdaten (agenten-zugriff/73, E331, E360)? Die eine Entscheidung dafür: Sie fragt die Liste des
 * Nutzers nach dem genannten und nach dem wirklichen Pfad und sieht nach, was am Pfad allein nicht steht: ob ein Ordner
 * darauf selbst ein Projekt ist und ob ein ganzer Ordner etwas aus einem Pfad der Liste enthält.
 */
import { isOwner } from '../../shared/agent-api/caller'
import type { CredentialFiles } from '../../shared/credential-files'
import { credentialList, type CredentialList, type MeasuredFrom } from '../../shared/credential-list'
import type { DataFolder, FileCheck, PathCaller } from '../ports/data-folder'
import type { RealPlaces } from '../ports/real-places'

/** Ein voller Pfad: an der Wurzel, auf einem Laufwerk oder im Netz. */
const ABSOLUTE = /^(?:[/\\]|[a-z]:)/i

type Options = NonNullable<Parameters<DataFolder['credentials']>[2]>

export function credentialRule(
  places: Pick<RealPlaces, 'placeOf' | 'isCheckout' | 'holds' | 'checkoutHolds'>,
  credentialFiles: () => CredentialFiles
): Pick<DataFolder, 'credentials' | 'credentialsIn' | 'credentialNames' | 'credentialsNow'> {
  let last: { files: string; list: CredentialList } | undefined
  /** Die Liste, wie sie jetzt gilt; ausgewertet nur, wenn sie eine andere ist als bei der letzten Frage. */
  function listNow(): CredentialList {
    const now = credentialFiles()
    const files = JSON.stringify(now)
    if (last?.files !== files) last = { files, list: credentialList(now) }
    return last.list
  }

  /** Die Antwort für einen Pfad ab `projects`, mit Nachsehen auf der Festplatte, wo er es allein nicht sagt. */
  async function isListedAt(
    list: CredentialList,
    path: string,
    projects: readonly string[],
    { tree = false, isCheckout = places.isCheckout }: { tree?: boolean; isCheckout?: typeof places.isCheckout }
  ) {
    const known = new Map(
      await Promise.all(list.asked(path, projects).map(async (folder) => [folder, await isCheckout(folder)] as const))
    )
    const from: MeasuredFrom = { projects, isOwnProject: (folder) => known.get(folder) }
    if (list.isListed(path, from)) return true
    if (!tree) return false
    if ((await Promise.all(list.below(path, from).map((names) => places.holds(path, names)))).includes(true))
      return true
    // Auch ein ganzer Worktree, oder ein Ordner über einem, nähme dessen gesperrten Ordner mit.
    return places.checkoutHolds(path, list.inProject)
  }

  /** Die Projekte, wie genannt und an ihrem wirklichen Ort. */
  async function bothWays(projects: readonly string[]): Promise<string[]> {
    const roots = await Promise.all(projects.map((project) => places.placeOf(project)))
    return [...projects, ...roots.flatMap((root) => (root ? [root.path] : []))]
  }

  /** Der Pfad, wie er genannt ist, und sein Ziel; beide zählen: Ein Verweis `.env` auf eine unverdächtige Datei ist zu. */
  async function namesOf(path: string, follow: boolean | undefined): Promise<string[]> {
    const place = await places.placeOf(path, { follow: follow ?? true })
    if (!place) return [path]
    return place.held ? [place.path] : [...new Set([path, place.path])]
  }

  async function credentials(path: string, caller: PathCaller, options: Options = {}): Promise<boolean> {
    if (isOwner(caller)) return false
    const list = listNow()
    // Ohne Pfade in der Liste genügt der Name; das spart den Blick auf die Festplatte.
    if (!list.hasPaths && list.isListed(path)) return true
    const from = list.hasPaths ? await bothWays(options.projects ?? []) : []
    for (const name of await namesOf(path, options.follow))
      if (await isListedAt(list, name, from, { tree: options.tree === true })) return true
    return false
  }

  async function credentialsIn(folder: string, caller: PathCaller, options: Options = {}): Promise<FileCheck> {
    if (isOwner(caller)) return () => false
    const list = listNow()
    // Der Name kommt aus der Auflistung selbst: So steht er auf der Festplatte, und kein Verweis führt weiter.
    if (!list.hasPaths) return (name) => list.isListed(name)
    const [from, folders] = await Promise.all([bothWays(options.projects ?? []), namesOf(folder, options.follow)])
    const checkouts = new Map<string, Promise<boolean | undefined>>()
    const isCheckout = (path: string) => {
      const known = checkouts.get(path) ?? places.isCheckout(path)
      checkouts.set(path, known)
      return known
    }
    return async (name) => {
      for (const one of folders) if (await isListedAt(list, `${one}/${name}`, from, { isCheckout })) return true
      return false
    }
  }

  return {
    credentials,
    credentialsIn,
    credentialsNow: listNow,
    credentialNames(caller, from) {
      if (isOwner(caller)) return () => false
      const list = listNow()
      if (!from) return (path) => list.isListed(path)
      const measured: MeasuredFrom = { projects: from.projects, isOwnProject: () => false }
      return (path) => list.isListed(ABSOLUTE.test(path) ? path : `${from.folder}/${path}`, measured)
    }
  }
}
