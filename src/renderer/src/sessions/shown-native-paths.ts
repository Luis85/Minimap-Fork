import { is } from 'valibot'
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
 * Patch-Inhalte folgen. Diese bleiben im Fenster und verhindern eine sichere Zuordnung. */
export function shownRequest(root: string | undefined, request: { kind: string; subject: string }) {
  if (request.kind !== 'file') return shownNativePaths(root)
  const [line = ''] = request.subject.split(/[\r\n]/, 1)
  const names = line.split(' → ')
  const shown = shownNativePaths(root, line, ...names)
  if (!line || line !== request.subject || names.length > 2) return { ...shown, root: undefined }
  return shown
}
