/**
 * Die Gespräche der Prüfung eines Tickets lesen (erweiterungen/27): Journal der Notizen des Workflows plus die
 * Verknüpfungen, die die Fähigkeit `review-threads` liefert. Wer fragt, kommt als `ReviewReader`, nie als Fenster oder
 * Verbindung; die Fensterrouten bauen ihn in `src/main/ipc/routes/review-reader.ts`. Senden und Verwerfen gehören dem
 * Anbieter; der Workflow kennt keinen.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { ImplOf } from '../../shared/capabilities'
import {
  linkedThread,
  projectReviewThread,
  type ReviewLink,
  type ReviewThreadQuery
} from '../../shared/workflow/review-thread'
import type { ReviewProfile } from '../ports/review-profile'
import type { ReviewNotes } from '../../shared/workflow/review-notes'
import { createReviewNotes } from './review-notes'

/** Die Haupt-Seite der Fähigkeit, wie sie der Workflow nutzt. */
export type ReviewThreadsMain = ImplOf<'review-threads', 'main'>
const unavailable = { reason: 'unavailable' } as const

/**
 * Wer die Gespräche einer Umgebung liest (workflow-board/75): die Umgebung als Wert, und ob die Frage nach einem `await`
 * noch gilt. Ein Fenster, das schließt oder einen anderen Ordner zeigt, fragt nicht mehr; ein Aufruf der Agenten-API
 * gilt bis zu seinem Abbruch.
 */
export interface ReviewReader {
  readonly environment: AbsolutePath
  stillAsked(): boolean
}

/**
 * Wurzel und Kennung der Gespräche der Umgebung. `none`: Der Anbieter führt dort keine, es gilt der Ordner der
 * Umgebung. `undefined`: keine Zuordnung (keine Umgebung, gescheitert, nicht erreichbar oder nicht mehr gefragt).
 */
export async function reviewBinding(reader: ReviewReader | undefined, threads: Pick<ReviewThreadsMain, 'root'>) {
  if (!reader) return
  try {
    const resolved = await threads.root({ context: reader.environment })
    if (!reader.stillAsked()) return
    if ('value' in resolved) return resolved.value
    if (resolved.reason === 'none') return 'none' as const
  } catch {
    // Ein nicht auflösbarer Verweis darf nie zu einer anderen Umgebung führen.
    return
  }
}

/**
 * Unter welchem Ordner die Notizen der Umgebung liegen: ohne Anbieter der Gespräche, oder wenn er dort keine führt, der
 * der Umgebung (erweiterungen/27). `undefined`: keine Zuordnung, dann liest und schreibt niemand.
 */
export async function notesRootOf(reader: ReviewReader, threads: Pick<ReviewThreadsMain, 'root'> | undefined) {
  if (!threads) return reader.environment
  const binding = await reviewBinding(reader, threads)
  return binding === 'none' ? reader.environment : binding?.root
}

async function linksOf(threads: ReviewThreadsMain, id: string): Promise<Map<string, ReviewLink> | undefined> {
  const read = await threads.links({ id }).catch(() => unavailable)
  return 'value' in read ? new Map(read.value.map(({ path, link }) => [path, link])) : undefined
}

/** Das Gespräch eines Tickets aus seinem Journal und seiner Verknüpfung. */
const threadAt = (id: string, path: string, journal: ReviewNotes['journal'], links: Map<string, ReviewLink>) =>
  linkedThread(id, path, projectReviewThread(id, path, journal), links.get(path))

/** Der Verlauf der Prüfung je Ticket und seine Verknüpfung mit dem Chat. */
export function createReviewThreads(data: ReviewProfile | undefined, threads: ReviewThreadsMain) {
  const notes = data && createReviewNotes(data)
  async function bound(reader: ReviewReader | undefined) {
    const binding = await reviewBinding(reader, threads)
    return binding === 'none' ? undefined : binding
  }
  return {
    async reviewThreads(reader: ReviewReader | undefined) {
      const binding = await bound(reader)
      if (!binding || !notes) return unavailable
      const result = notes.journals(binding.root)
      if ('reason' in result) return unavailable
      const links = await linksOf(threads, binding.id)
      if (!links) return unavailable
      const journals = new Map(result.entries.map((entry) => [entry.path, entry.journal]))
      const all = [...new Set([...journals.keys(), ...links.keys()])].flatMap(
        (path) => threadAt(binding.id, path, journals.get(path) ?? [], links) ?? []
      )
      return { threads: all }
    },
    async reviewThread({ path, reference }: ReviewThreadQuery, reader: ReviewReader | undefined) {
      const binding = await bound(reader)
      if (!binding || !notes) return unavailable
      if (reference && (reference.environment !== binding.id || reference.ticket !== path)) return unavailable
      const state = notes.read(binding.root, path)
      if ('reason' in state) return unavailable
      const links = await linksOf(threads, binding.id)
      if (!links) return unavailable
      const thread = threadAt(binding.id, path, state.journal, links)
      if (reference && reference.threadId !== thread?.reference.threadId) return unavailable
      return thread ? { thread } : { reason: 'missing' as const }
    }
  }
}
