/**
 * Das Journal eines Agenten (agents-actors-and-personas/71, E36, E154): JSON-Zeilen unter
 * `.minimap/agents/<id>/journal/`, von Git ausgenommen durch die `.gitignore` des Ordners. Ordner und Datei entstehen
 * erst mit dem ersten Takt; ein geöffnetes Projekt ändert sich davon nicht.
 *
 * **Vertrauen (Z5):** Der Name der Datei hängt an einem Geheimnis dieses Rechners (`name`). Ein Journal, das jemand mit
 * dem Projekt verteilt, hat einen anderen Namen und wird nie gelesen; sonst könnte es offene Gedanken und fremde
 * Sessions unterschieben.
 *
 * Eine Zeile ist geschrieben oder nicht (`EnvironmentFiles.update` ersetzt die Datei als Ganzes). Wird die Datei zu
 * groß, beginnt sie neu mit dem gekürzten Weltbild (`pruned`). Ein unlesbares Journal fasst Minimap nicht an: Der Agent
 * ruht, statt mit leerem Gedächtnis alles noch einmal zu tun.
 *
 * **Was hier steht, lässt sich wieder lesen:** Geschrieben wird nur, was das Schema des Lesens annimmt (es kürzt lange
 * Texte), und nur, was in `maxBytes` passt. Füllt Offenes die Datei, nimmt sie keine neue Nachricht mehr an (`full`);
 * die Hälfte bleibt frei für das Ende von dem, was begonnen ist.
 */
import * as v from 'valibot'
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { journalEntrySchema, pruned, replay, type JournalEntry, type World } from '../../shared/agents/world'
import { parsedJson } from '../../shared/workflow/repo-config'
import type { EnvironmentFiles } from '../ports/environment-files'

type JournalFiles = Pick<EnvironmentFiles, 'kind' | 'makeFolder' | 'readText' | 'update' | 'createExclusive'>

const IGNORE = 'journal/\nwork/\n'
/** Ab so vielen Bytes beginnt die Datei neu. */
const COMPACT_AT = 512 * 1024
/** Größer wird die Datei nie, und so weit wird sie gelesen. Über `COMPACT_AT` hinaus wächst sie nur mit Offenem. */
const maxBytes = 16 * 1024 * 1024
/** Bis hier nimmt sie neue Nachrichten an. */
const MESSAGES_UNTIL = maxBytes / 2

const bytesOf = (text: string): number => Buffer.byteLength(text, 'utf8')

/** Die Zeile, wie das Lesen sie annimmt; `undefined`, wenn es sie ablehnte. */
function lineOf(entry: JournalEntry): string | undefined {
  const parsed = v.safeParse(journalEntrySchema, entry)
  return parsed.success ? `${JSON.stringify(parsed.output)}\n` : undefined
}

/** Die Zeilen der Datei; eine, die niemand hier geschrieben hat, macht das Journal unlesbar. */
function entriesOf(text: string): JournalEntry[] | undefined {
  const entries: JournalEntry[] = []
  for (const raw of text.split('\n')) {
    if (!raw) continue
    const parsed = v.safeParse(journalEntrySchema, parsedJson(raw))
    if (!parsed.success) return undefined
    entries.push(parsed.output)
  }
  return entries
}

export interface AgentJournal {
  readonly world: World
  /**
   * Hängt eine Zeile an; `before` ist das Weltbild ohne sie, falls die Datei neu beginnt. `full`: Es ist zu viel offen;
   * die Datei ist unverändert.
   */
  append(entry: JournalEntry, before: World): Promise<'written' | 'full' | 'failed'>
}

export async function openAgentJournal(
  files: JournalFiles,
  root: AbsolutePath,
  agentId: string,
  name: string
): Promise<AgentJournal | { reason: 'journal-unavailable' }> {
  const unavailable = { reason: 'journal-unavailable' } as const
  const metadata = childEntry(ROOT_ENTRY, '.minimap')
  const agents = childEntry(metadata, 'agents')
  const own = childEntry(agents, agentId)
  const folder = own && childEntry(own, 'journal')
  const file = folder && childEntry(folder, `${name}.jsonl`)
  if (!own || !folder || !file) return unavailable
  const folders: readonly EntryPath[] = [metadata, agents, own, folder]

  /** Kein Ordner auf dem Weg ist ein Verweis: Das Journal bleibt im Projekt. `undefined`: Es gibt ihn noch nicht. */
  async function placed(create: boolean): Promise<boolean | undefined> {
    for (const entry of folders) {
      const kind = await files.kind(root, entry, { follow: false })
      if (kind === 'folder') continue
      if (typeof kind === 'string' || kind.reason !== 'missing') return false
      if (!create) return undefined
      const made = await files.makeFolder(root, entry)
      if (typeof made !== 'string') return false
      if (made === 'exists' && (await files.kind(root, entry, { follow: false })) !== 'folder') return false
    }
    return true
  }

  async function prepared(ignore: EntryPath): Promise<boolean> {
    if (!(await placed(true))) return false
    const written = await files.createExclusive(root, ignore, IGNORE)
    return !('reason' in written) || written.reason === 'exists'
  }

  const there = await placed(false)
  if (there === false) return unavailable
  const read = there ? await files.readText(root, file, { maxBytes }) : ({ reason: 'missing' } as const)
  if ('reason' in read && read.reason !== 'missing') return unavailable
  const entries = 'text' in read ? entriesOf(read.text) : []
  if (!entries) return unavailable

  return {
    world: replay(entries),
    async append(entry, before) {
      const added = lineOf(entry)
      if (!added || !(await prepared(childEntry(own, '.gitignore')))) return 'failed'
      const limit = entry.kind === 'tick' && entry.input.type === 'message' ? MESSAGES_UNTIL : maxBytes
      let full = false
      const result = await files.update(
        root,
        file,
        (text = '') => {
          const start =
            bytesOf(text) < COMPACT_AT ? text : lineOf({ kind: 'world', at: entry.at, world: pruned(before) })
          full = start !== undefined && bytesOf(start + added) > limit
          return start === undefined || full ? undefined : start + added
        },
        { create: true, maxBytes }
      )
      if (full) return 'full'
      return 'reason' in result || !result.written ? 'failed' : 'written'
    }
  }
}
