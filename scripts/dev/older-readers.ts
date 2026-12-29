// Welche älteren Fassungen einen zurückgeschriebenen Bestand der Chats lesen (remote-control/375). Es antwortet ihr eigener
// Leseweg, eingefroren unter `older-readers/`: Beide lehnen die ganze Datei ab, sobald ein Chat ein Feld trägt, das sie
// nicht kennen, und zeigten dann keinen einzigen.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInThisContext } from 'node:vm'

const FROZEN = [
  { name: 'Beta 9', file: 'beta-9.js.txt' },
  { name: 'main 90a470280c', file: 'main-90a4.js.txt' }
] as const
type OlderVersion = (typeof FROZEN)[number]['name']
interface Reader {
  readChats(value: unknown): { value: unknown[] } | { reason: string }
}

/** Liest diese Fassung den Inhalt von `native-sessions.json`, und zwar jeden Chat darin? `source`: der Ordner dieser Datei. */
export function isReadBy(version: OlderVersion, content: { entries: readonly unknown[] }, source: string): boolean {
  const { file } = FROZEN.find(({ name }) => name === version)!
  const text = readFileSync(join(source, 'older-readers', file), 'utf8')
  const reader = runInThisContext(`(() => {\n${text}\nreturn olderReader\n})()`) as Reader
  // Der Leser ändert, was er bekommt.
  const read = reader.readChats(JSON.parse(JSON.stringify(content)))
  return 'value' in read && read.value.length === content.entries.length
}

/** Ein Satz je Fassung, aus der Prüfung genau dieses Inhalts. */
export const readersOf = (content: { entries: readonly unknown[] }, source: string): string[] => [
  'Das Ergebnis lesen:',
  '  ja    der letzte Stand vor dem Umzug (efcb07e068)',
  ...FROZEN.map(({ name }) => `  ${isReadBy(name, content, source) ? 'ja   ' : 'nein '} ${name}`)
]
