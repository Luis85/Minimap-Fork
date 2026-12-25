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
 */
import * as v from 'valibot'
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { journalEntrySchema, pruned, replay, type JournalEntry, type World } from '../../shared/agents/world'
import { parsedJson } from '../../shared/workflow/repo-config'
import type { EnvironmentFiles } from '../ports/environment-files'

type JournalFiles = Pick<EnvironmentFiles, 'kind' | 'makeFolder' | 'readText' | 'update' | 'createExclusive'>

const IGNORE = 'journal/\nwork/\n'
/** Ab dieser Länge beginnt die Datei neu; gelesen wird bis zum Vierfachen. */
const COMPACT_AT = 512 * 1024
const maxBytes = 4 * COMPACT_AT

const line = (entry: JournalEntry): string => `${JSON.stringify(entry)}\n`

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
  /** Hängt eine Zeile an; `before` ist das Weltbild ohne sie, falls die Datei neu beginnt. */
  append(entry: JournalEntry, before: World): Promise<boolean>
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
      if (!(await prepared(childEntry(own, '.gitignore')))) return false
      const result = await files.update(
        root,
        file,
        (text = '') =>
          text.length < COMPACT_AT
            ? text + line(entry)
            : line({ kind: 'world', at: entry.at, world: pruned(before) }) + line(entry),
        { create: true, maxBytes }
      )
      return !('reason' in result)
    }
  }
}
