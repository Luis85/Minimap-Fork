/**
 * Was zwischen dem Start des Kerns und „bereit“ geschieht: Er öffnet die Ordner aus `--folder`, und mit `--remote` beginnt
 * danach die Freigabe (remote-control/85, 369). Ohne `--folder` öffnet er dafür die zuletzt offenen Projekte; gibt es
 * keine, startet er trotzdem, und das Handy öffnet ein zuletzt benutztes.
 *
 * Ohne `--remote` bleibt ein Ordner, der seit der Prüfung in der CLI verschwand, einfach zu. Mit `--remote` gilt für
 * genannte Ordner alles oder nichts: Fehlt einer, gibt es keine Freigabe, und der Kern endet mit dem Grund.
 */
import type { RemoteServeReason } from '../../shared/agent-api/own-commands'
import { absolutePath, type AbsolutePath } from '../../shared/brands'
import type { EnvironmentOpener } from '../environment'
import type { Disposable } from '../ports/disposable'
import type { Logger } from '../ports/logger'
import type { ServedShare, ServeShare } from '../ports/served-share'
import type { ServeRun } from './serve-run'

interface ServeStart {
  serve: Pick<ServeRun, 'folders' | 'remote'>
  opener: Pick<EnvironmentOpener, 'openWithoutWindow' | 'openEnvironments'>
  /** Die Projekte, die zuletzt offen waren, in der App oder am Server. */
  lastOpen(): readonly AbsolutePath[]
  /** Fehlt, solange dieses Programm keine Freigabe am Terminal kann. */
  share: ServeShare | undefined
  own(resource: Disposable): unknown
  log: Pick<Logger, 'error'>
}

/** `notShared`: der Grund, warum es keine Freigabe gibt; ohne Grund ist alles, was verlangt war, offen. */
interface Started {
  notShared?: RemoteServeReason
  share?: ServedShare
}

export async function startServed({
  serve: { folders, remote },
  opener,
  lastOpen,
  share,
  own,
  log
}: ServeStart): Promise<Started> {
  const open = async (folder: string): Promise<boolean> => {
    const opened = await opener.openWithoutWindow(folder)
    if ('reason' in opened) log.error('serve.folder', opened.reason)
    return !('reason' in opened)
  }
  if (!remote) {
    await Promise.all(folders.map(open))
    return {}
  }
  if (remote.refused) return { notShared: remote.refused }
  if (!share) return { notShared: 'remote-unavailable' }
  const projects: AbsolutePath[] = [...new Set(folders)].map(absolutePath)
  const all = await Promise.all((projects.length > 0 ? projects : lastOpen()).map(open))
  // Wurde ein Ordner seit der Prüfung gegen einen Verweis getauscht, ist ein anderer offen als der gewählte.
  const chosen = projects.every((folder) => opener.openEnvironments().includes(folder))
  if (projects.length > 0 && (all.includes(false) || !chosen)) return { notShared: 'folder-not-found' }
  // Bleibt die lokale Tür zu, endet der Kern gleich: Dann beginnt auch keine Freigabe.
  if (!(await remote.doorOpen)) return {}
  try {
    const shared = await share({ pair: remote.pair })
    if ('reason' in shared) return { notShared: shared.reason }
    own(shared)
    return { share: shared }
  } catch (error) {
    log.error('serve.remote', error)
    return { notShared: 'remote-failed' }
  }
}
