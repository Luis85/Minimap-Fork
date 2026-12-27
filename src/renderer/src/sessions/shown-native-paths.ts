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

/** Codex zeigt „alter → neuer Pfad“ und anschließend einen Patch. Der Patch bleibt im Fenster.
 * Die übrigen Änderungen dieser Freigabe liegen unter dem geprüften Arbeitsordner. */
export function shownRequest(root: string | undefined, request: { kind: string; subject: string }) {
  const files = request.kind === 'file' ? request.subject.split(/\r?\n/, 1)[0]?.split(' → ') : undefined
  return shownNativePaths(root, ...(files ?? []))
}
