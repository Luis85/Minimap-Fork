/**
 * Lesen des Journals (erweiterungen/15), mit Node allein, ohne Electron und
 * ohne laufende App: so liest `since` im Kern, und so kann die CLI
 * (the-minimap-cli) es nachbauen (Format in `docs/ereignisse.md`). Nur ganze
 * Zeilen zählen (mit `\n` am Ende); eine Zeile, die kein Ereignis des Katalogs
 * ist (kaputt, halb geschrieben, aus einer anderen Fassung), wird übersprungen.
 */
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import * as v from 'valibot'
import { coreEventSchema, type CoreEvent } from '../../../shared/contract/events'
import { byAge, fileName, journalFile } from './files'

/** Die Dateien des Journals in `folder`, älteste zuerst; ein fehlender Ordner hat keine. */
async function journalFiles(folder: string): Promise<string[]> {
  const names = await readdir(folder).catch(() => [])
  return names
    .flatMap((name) => journalFile(name) ?? [])
    .sort(byAge)
    .map(fileName)
}

/** Jede ganze Zeile des Journals, in der Reihenfolge; eine Datei, die nicht zu lesen ist, fehlt. */
export async function* journalLines(folder: string): AsyncGenerator<string> {
  for (const name of await journalFiles(folder)) {
    const text = await readFile(join(folder, name), 'utf8').catch(() => '')
    const lines = text.split('\n')
    // Das Stück nach dem letzten `\n` ist noch nicht (oder nie ganz) geschrieben.
    lines.pop()
    yield* lines
  }
}

/** Das Ereignis einer Zeile, oder `undefined`, wenn sie keins des Katalogs ist. */
export function parseJournalLine(line: string): CoreEvent | undefined {
  let value: unknown
  try {
    value = JSON.parse(line)
  } catch {
    return undefined
  }
  const parsed = v.safeParse(coreEventSchema, value)
  return parsed.success ? parsed.output : undefined
}

/** Alle Ereignisse des Journals in `folder`, in der Reihenfolge, wie die CLI sie ohne App liest. */
export async function readJournal(folder: string): Promise<CoreEvent[]> {
  const events: CoreEvent[] = []
  for await (const line of journalLines(folder)) {
    const event = parseJournalLine(line)
    if (event) events.push(event)
  }
  return events
}
