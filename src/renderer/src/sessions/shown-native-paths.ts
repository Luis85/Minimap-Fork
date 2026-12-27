import type { NativeEvent } from '../../../shared/sessions/native-session'
import { is } from 'valibot'
import { targets } from '../../../shared/provider-settings'
import { cwd } from '../../../shared/sessions/native-values'

/** Auch fremde Arbeitsordner, gelöschte Dateien und Ziele außerhalb der Umgebung gehören in die Prüfung.
 * Anders als beim Öffnen einer Vorschau darf hier kein Pfad auf die Umgebung beschränkt werden. */
export function shownNativePaths(root: string | undefined, ...entries: (string | undefined)[]) {
  const paths = new Set<string>()
  if (root) paths.add(root)
  for (const entry of entries) {
    if (!entry) continue
    paths.add(root && !is(cwd, entry) ? root + '/' + entry : entry)
  }
  return { root, paths: [...paths] }
}

/** Ein Pfeil kann auch im Namen stehen. Hinter der ersten Zeile können weitere Ziele oder
 * Patch-Inhalte folgen. Nur Codex prüft in fileProposal jedes Ziel einschließlich Umbenennungen
 * gegen den Arbeitsordner. Der Patch bleibt im Fenster, auch bei unbekanntem Anbieter. */
export function shownRequest(
  root: string | undefined,
  request: { kind: string; subject: string },
  provider: string | undefined
) {
  if (request.kind !== 'file') return shownNativePaths(root)
  const [line = ''] = request.subject.split(/[\r\n]/, 1)
  const names = line.split(' → ')
  const shown = shownNativePaths(root, line, ...names)
  const uncertain = !line || line !== request.subject || names.length > 2
  if (uncertain && provider !== targets.chat.instanceId) return { ...shown, root: undefined }
  return shown
}

/** Befehle und Suchtexte sind keine Dateinamen. Eine Fundstelle kann dennoch einen Pfad nennen. */
export function shownActivity(
  root: string | undefined,
  event: NativeEvent,
  evidence: string | undefined,
  provider: string | undefined
) {
  if (event.kind === 'requested') return shownRequest(root, event.request, provider)
  if (event.kind !== 'tool') return undefined
  const item = event.tool
  const file = item.action === 'file' || (item.action === 'read' && item.exploration !== 'search')
  return shownNativePaths(item.cwd ?? root, file ? item.target : undefined, item.previous, item.previewPath, evidence)
}
