/**
 * Die Dateien einer wartenden Anfrage, für die Frage nach Zugangsdaten (agenten-zugriff/73). Claude und Ollama nennen
 * eine Datei und legen die Änderung daneben (`change`). Codex legt Namen und Diffs in einen Text; welche Zeilen darin
 * Namen sind, sagt der Text allein nicht, denn der Inhalt einer neuen Datei steht dort ohne Vorzeichen.
 */
import type { NativeEvent, NativeSnapshot } from '../../shared/sessions/native-session'

type Request = Extract<NativeSnapshot, { phase: 'active' }>['pending'][number]

interface RequestFiles {
  /** Die Namen ohne Inhalt, je Datei eine Zeile. */
  names: string
  /** Alle betroffenen Pfade, auch der alte einer Umbenennung; `undefined`, wenn sie nicht feststehen. */
  paths: string[] | undefined
}

type Tool = Extract<NativeEvent, { kind: 'tool' }>['tool']

/** Eine gemeldete Datei in der Form, in der sie im Text der Anfrage steht (`fileProposal` in `adapters/codex/approvals.ts`). */
function partOf({ target = '', previous, diff }: Tool) {
  const renamed = previous !== undefined
  const name = renamed ? `${previous} → ${target}` : target
  return { name, paths: renamed ? [target, previous] : [target], text: `${name}\n${diff?.text ?? ''}` }
}

/**
 * Setzt den Text aus den Dateien zusammen, die Codex zuletzt dazu meldete. Nur wenn er genau so aufgeht, sind es alle.
 */
function composed({ subject, actionId }: Request, events: readonly NativeEvent[]): RequestFiles | undefined {
  const parts = events.flatMap((e) => (e.kind === 'tool' && e.tool.actionId === actionId ? [partOf(e.tool)] : []))
  let length = -1
  let first = parts.length
  while (first > 0 && length < subject.length) length += parts[--first]!.text.length + 1
  const files = parts.slice(first)
  if (files.map(({ text }) => text).join('\n') !== subject) return undefined
  return { names: files.map(({ name }) => name).join('\n'), paths: files.flatMap(({ paths }) => paths) }
}

/** `undefined`, wenn die Anfrage keine Datei betrifft. `events`: was der laufende Auftrag bisher meldete. */
export function requestFiles(request: Request, events: readonly NativeEvent[]): RequestFiles | undefined {
  const { kind, subject, change } = request
  if (kind !== 'file' && !change) return undefined
  if (change || !(/[\r\n]/.test(subject) || subject.includes(' → '))) return { names: subject, paths: [subject] }
  // Die erste Zeile ist immer ein Name.
  return composed(request, events) ?? { names: subject.split(/[\r\n]/, 1)[0]!, paths: undefined }
}
