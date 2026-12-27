/**
 * Die Dateien einer wartenden Anfrage, für die Frage nach Zugangsdaten (agenten-zugriff/73). Claude und Ollama nennen
 * eine Datei und legen die Änderung daneben (`change`). Codex legt Namen und Diffs in einen Text; welche Zeilen darin
 * Namen sind, sagt der Text allein nicht. Der Adapter nennt die Dateien darum eigens (`files`).
 */
import type { NativeSnapshot } from '../../shared/sessions/native-session'

type Request = Extract<NativeSnapshot, { phase: 'active' }>['pending'][number]

interface RequestFiles {
  /** Die Namen ohne Inhalt, je Datei eine Zeile. */
  names: string
  /** Alle betroffenen Pfade, auch der alte einer Umbenennung; `undefined`, wenn sie nicht feststehen. */
  paths: string[] | undefined
}

/** `undefined`, wenn die Anfrage keine Datei betrifft. */
export function requestFiles({ kind, subject, change, files }: Request): RequestFiles | undefined {
  if (files?.length)
    return {
      names: files.map(({ path, previous }) => (previous ? `${previous} → ${path}` : path)).join('\n'),
      paths: files.flatMap(({ path, previous }) => (previous ? [path, previous] : [path]))
    }
  if (kind !== 'file' && !change) return undefined
  if (change || !(/[\r\n]/.test(subject) || subject.includes(' → '))) return { names: subject, paths: [subject] }
  // Die erste Zeile ist immer ein Name.
  return { names: subject.split(/[\r\n]/, 1)[0]!, paths: undefined }
}
