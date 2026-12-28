/**
 * Der Dienst hinter dem Port „Die Prüfung eines Tickets lesen“ (`ports/review-reading.ts`, workflow-board/79), je
 * Umgebung. Er hält nichts: Was gespeichert ist, steht im Profil, die Dateien liegen im Projekt.
 *
 * Belege, Notizen und Rückgaben liegen im Profil, handeln aber von einem Ticket. Darum entscheidet dessen Ort, wer sie
 * lesen darf (`refused`), und aus dem Code einer Rückgabe fehlt, was für den Aufrufer zu ist.
 */
import { join } from 'node:path'
import { isOwner } from '../../shared/agent-api/caller'
import type { AbsolutePath } from '../../shared/brands'
import { coveredBy } from '../../shared/git/covered-rows'
import { sniffImageType } from '../../shared/workflow/images'
import { withoutSources, type Assignment } from '../../shared/workflow/assignment'
import { listedPath } from '../../shared/workflow/paths'
import type { ReturnSnapshot } from '../../shared/workflow/return-history'
import { agentView } from '../ports/data-folder'
import type { ServiceViewer, SharedService } from '../ports/environment-services'
import type { ReviewReading } from '../ports/review-reading'
import { ticketRefusal, type TicketRefusal } from './closed-ticket'
import { workflowConfigOf, type ConfigParts } from './follow'
import { createPointEvidence } from './point-evidence'
import { changedSinceReturn, readReturns } from './return-sources'
import type { ReviewParts } from './review-parts'
import { createReviewNotes } from './review-notes'
import { reviewQueue } from './review-queue'
import { notesRootOf } from './review-threads'
import { runbookFor } from './runbook'

/** Was erst mit den Routen entsteht: unabhängige Prüfung, laufende Prüfungen, Gespräche und die Quellen einer Rückgabe. */
export type ReviewSources = Pick<ReviewParts, 'automaticReview' | 'returnSources' | 'reviewBusy' | 'reviewThreads'>

export type ReviewReadingParts = ConfigParts &
  Pick<ReviewParts, 'board' | 'reviewProfile'> & {
    /** Bei jeder Frage neu gelesen; `undefined`: noch nicht verbunden, dann gilt der Weg ohne sie. */
    reviewSources(): ReviewSources | undefined
  }

const unavailable = { reason: 'unavailable' } as const
const noIndependent = { enabled: false, state: 'unavailable', head: null, report: null } as const

export const createReviewReadings =
  (parts: ReviewReadingParts) =>
  (environment: AbsolutePath): SharedService<ReviewReading> => {
    const { reviewProfile } = parts
    const { state } = parts.board
    const notes = createReviewNotes(reviewProfile)
    const queued = reviewQueue(parts)

    const notesRoot = (signal: AbortSignal) =>
      notesRootOf({ environment, stillAsked: () => !signal.aborted }, parts.reviewSources()?.reviewThreads?.())

    function viewed(viewer: ServiceViewer): ReviewReading {
      const files = agentView(parts.files, viewer)
      const own = { ...parts, files }

      /** Jede Frage beginnt hier und wartet den ersten Blick auf die Worktrees ab: Vorher gälte still die Fassung im Hauptordner. */
      async function refused(ticket: string): Promise<TicketRefusal | undefined> {
        await state.worktreesLooked?.(environment)
        return ticketRefusal(viewer, state, parts.files, environment, ticket)
      }

      const rule = isOwner(viewer) ? undefined : parts.files.dataFolder
      const shutFolder = async (folder: string | undefined): Promise<boolean> =>
        folder !== undefined && (await rule?.closed(folder, viewer)) === true

      /**
       * Nur die Zeilen, deren Datei in `folder` für diesen Aufrufer offen ist. Es zählt auch ihr Ort im Hauptordner, gleich in
       * welchem Worktree sie liegt, und bei einer Umbenennung beide Namen. Worktrees kennt das Board nur, wenn die Umgebung
       * selbst der Hauptordner ist.
       */
      async function open<T extends { path: string; from?: string | null }>(
        folder: string,
        rows: readonly T[]
      ): Promise<T[]> {
        if (!rule) return [...rows]
        const shutName = async (name: string) =>
          (await shutFolder(join(folder, name))) || rule.closedInRepository(environment, name, viewer)
        const shut = await Promise.all(
          rows.map(async ({ path, from }) => (await shutName(path)) || (!!from && (await shutName(from))))
        )
        return rows.filter((_, index) => !shut[index])
      }

      /**
       * Der festgehaltene Auftrag trägt den Volltext der verknüpften Dateien. Es zählt die Liste von jetzt, nicht die beim
       * Festhalten (agenten-zugriff/73).
       */
      async function assignmentSeen(original: Assignment | null): Promise<Assignment | null> {
        if (!original || !rule) return original
        const paths = original.sources.map(({ path }) => path)
        const shut = await Promise.all(
          paths.map((path) => rule.credentials(join(environment, path), viewer, { projects: [environment] }))
        )
        return withoutSources(
          original,
          paths.filter((_path, index) => shut[index])
        )
      }

      async function codeSeen(code: ReturnSnapshot['code']): Promise<ReturnSnapshot['code']> {
        if (!code || (await shutFolder(code.worktree))) return null
        const { worktree, files: listed } = code
        const isListed = rule?.credentialNames(viewer, { folder: worktree, projects: [worktree] }) ?? (() => false)
        return {
          ...code,
          files: listed && (await open(worktree, listed)),
          // Von einer Datei mit Zugangsdaten bleibt der Name (agenten-zugriff/73), auch wenn der Diff einer anderen sie zeigt.
          open: (await open(worktree, code.open)).map((file) =>
            [file, ...coveredBy(code.open, file)].some(({ path, from }) => isListed(path) || (!!from && isListed(from)))
              ? { ...file, patch: null, text: null }
              : file
          ),
          accepted: await open(worktree, code.accepted)
        }
      }

      async function seen(entry: ReturnSnapshot): Promise<ReturnSnapshot> {
        const { worktree, ...ticket } = entry.ticket
        const named = worktree !== undefined && !(await shutFolder(worktree)) ? { worktree } : {}
        return {
          ...entry,
          ticket: { ...ticket, ...named },
          code: await codeSeen(entry.code),
          original: await assignmentSeen(entry.original)
        }
      }

      async function history(ticket: string, signal: AbortSignal) {
        const entry = listedPath(ticket)
        if (!entry || entry !== ticket) return unavailable
        const root = await notesRoot(signal)
        if (!root) return unavailable
        return queued(root, entry, () => readReturns(own, root, environment, entry))
      }

      const evidence = async () =>
        createPointEvidence(reviewProfile, files, state, environment, (await workflowConfigOf(own, environment)).root)

      return {
        async evidence(ticket) {
          const shut = await refused(ticket)
          if (shut) return shut
          const reply = (await evidence()).read(ticket)
          if (!('reason' in reply)) return reply
          return { reason: reply.reason === 'invalid' ? 'invalid' : 'failed' }
        },
        async asset(ticket, id) {
          const shut = await refused(ticket)
          if (shut) return shut
          const reply = await (await evidence()).asset(ticket, id)
          if (!('reason' in reply)) return { data: reply.data, mimeType: sniffImageType(reply.data) }
          const { reason } = reply
          return { reason: reason === 'size' || reason === 'count' ? 'failed' : reason }
        },
        async extraChoices(scope) {
          const shut = await refused(scope.ticket)
          if (shut) return shut
          const choices = reviewProfile.extras.read(environment, scope)
          return 'reason' in choices ? choices : open(scope.worktree, choices)
        },
        async returns(ticket, { signal }) {
          const shut = await refused(ticket)
          if (shut) return shut
          const found = await history(ticket, signal)
          return 'reason' in found ? found : { entries: await Promise.all(found.entries.map(seen)) }
        },
        async changedSince({ ticket, id, head }, { signal }) {
          const shut = await refused(ticket)
          if (shut) return shut
          const found = await history(ticket, signal)
          const last = 'entries' in found ? found.entries.at(-1) : undefined
          if (last?.id !== id) return null
          const changed = await changedSinceReturn(parts.reviewSources()?.returnSources, environment, last, head)
          if (!changed || !last.code) return changed
          return (
            await open(
              last.code.worktree,
              changed.map((path) => ({ path }))
            )
          ).map(({ path }) => path)
        },
        async independent(ticket) {
          const shut = await refused(ticket)
          if (shut) return shut
          return (await parts.reviewSources()?.automaticReview?.read(environment, ticket)) ?? noIndependent
        },
        async runbook(ticket) {
          const shut = await refused(ticket)
          if (shut) return shut
          const { root } = await workflowConfigOf(own, environment)
          const reply = await (await runbookFor(files, state, environment, root, ticket)).read()
          if (!('reason' in reply)) return reply
          return reply.reason === 'invalid' ? { reason: 'invalid' } : unavailable
        },
        async notes(ticket, { signal }) {
          const shut = await refused(ticket)
          if (shut) return shut
          const root = await notesRoot(signal)
          if (!root) return unavailable
          const reply = notes.read(root, ticket)
          if (!('reason' in reply)) return reply
          return reply.reason === 'invalid' ? { reason: 'invalid' } : unavailable
        },
        async design(ticket) {
          const shut = await refused(ticket)
          if (shut) return shut
          return (await state.assignments?.design(environment, ticket)) ?? null
        },
        async assignment(ticket) {
          const shut = await refused(ticket)
          if (shut) return shut
          const config = await workflowConfigOf(own, environment)
          const found = await state.assignments?.view(state, environment, config, ticket)
          if (!found) return { original: null, current: null }
          return { ...found, original: await assignmentSeen(found.original) }
        }
      }
    }
    return { for: viewed }
  }
