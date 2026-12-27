/** Fremde YAML-Werte, die sich schnell lesen, aber mit `toString` von `yaml` sehr langsam ganz neu schreiben. */
import { expect } from 'vitest'

/** Je Form der Wert eines Schlüssels mit rund `size` Zeichen; er steht im Kopf hinter `x: `. */
export const costlyValues = (size: number): [string, string][] => {
  const lists = '['.repeat(500) + 'a #c\n ' + ']'.repeat(500) + ','
  return [
    ['tiefe Listen mit Kommentar', `[${lists.repeat(Math.floor(size / lists.length))}]`],
    ['gefalteter Text mit Leerzeichen', `>\n  a\n${'   \n'.repeat(size / 4)}   b\n  c`],
    ['gefalteter Text mit Tabs', `>\n  a\n${'  \t\n'.repeat(size / 4)}   b\n  c`],
    ['Leerzeilen in tiefen Listen', `${'['.repeat(300)}"${'a\n\n '.repeat(size / 5)}"${']'.repeat(300)}`]
  ]
}

/** Die Rechenzeit dieses Threads in Millisekunden: Was der Rechner nebenher tut, zählt kaum mit. */
const elapsed = async (run: () => unknown): Promise<number> => {
  const start = process.threadCpuUsage()
  await run()
  const { user, system } = process.threadCpuUsage(start)
  return (user + system) / 1000
}

/** Schreiben darf nur ein Vielfaches des Lesens kosten: Auf einem langsamen Rechner dauert auch das Lesen länger. */
export async function expectQuick(read: () => unknown, write: () => unknown): Promise<void> {
  const reading = await elapsed(read)
  expect(await elapsed(write)).toBeLessThan(6 * reading + 500)
}
