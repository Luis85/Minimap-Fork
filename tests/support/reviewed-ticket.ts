/**
 * Ein Ticket mitten in der Prüfung (workflow-board/79): Belege, Notizen, eine Rückgabe, Auftrag, Entwurf und Prüfablauf,
 * gespeichert wie von der App. `name` steht in jeder Antwort, damit ein Test sieht, aus welchem Ordner sie kommt.
 */
import type { ReviewProfile } from '@src/main/ports/review-profile'
import { createReviewNotes, type ReviewSources } from '@src/main/workflow'
import type { AbsolutePath } from '@src/shared/brands'
import { sha256OfBytes, sha256OfText } from '@src/main/adapters/node-hash'
import type { ReturnSnapshot } from '@src/shared/workflow/return-history'
import { ticket } from '../unit/builders'

export const ASSET_ID = '4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f10'
export const LOG_ID = '4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f11'
export const RETURN_ID = '4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f12'
const STEP_ID = '4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f13'
/** Der Stand, gegen den die Rückgabe entschieden wurde, und der danach. */
export const RETURNED_HEAD = 'a'.repeat(40)
export const HEAD = 'b'.repeat(40)
export const WORKTREE = '/tree'

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]

/** Dateien und Speicher eines geprüften Tickets `path` (`…/issues/NN-….md`). */
export function reviewedTicket(path: string, name: string) {
  const issues = path.slice(0, path.lastIndexOf('/'))
  const number = path.slice(issues.length + 1).split('-')[0]!
  const design = `${issues.slice(0, -'/issues'.length)}/prototype/entwurf.html`
  const html = `<h1>${name}</h1>`
  const image = new Uint8Array([...PNG, name.length])
  const log = new TextEncoder().encode(`Protokoll ${name}`)
  const srcOf = (id: string, ext: string) => `assets/${number}-proof-${id}-1.${ext}`
  const files: Record<string, string | Uint8Array> = {
    [path]: `# ${number}: ${name}\n\n**Type:** task\n\n**Status:** ready-for-agent\n\n[Entwurf](../prototype/entwurf.html)\n`,
    [design]: html,
    [`${issues}/${srcOf(ASSET_ID, 'png')}`]: image,
    [`${issues}/${srcOf(LOG_ID, 'bin')}`]: log,
    [`${issues}/runbooks/${number}.json`]: JSON.stringify({
      version: 1,
      steps: [
        {
          ...{ id: STEP_ID, type: 'manual', name, reference: '', environment: '', command: '', details: '' },
          status: 'open'
        }
      ]
    })
  }
  const assignment = {
    ...{ format: 1 as const, startedAt: 1, path, hash: 'h1', commit: null, title: name, description: '' },
    ...{ criteria: [], plans: [], sections: [], sources: [{ path: design, text: html, hash: sha256OfText(html) }] }
  }
  const scope = { ticket: path, worktree: WORKTREE, head: HEAD, assignment: 'h1' }
  const evidence = {
    ...{ pointId: 'criterion:0', revision: 'r1', anchorKey: 'Eins', target: 'point' as const, text: name },
    files: [
      {
        ...{ id: ASSET_ID, name: 'bild.png', src: srcOf(ASSET_ID, 'png'), mime: 'image/png' as const },
        ...{ hash: sha256OfBytes(image), size: image.byteLength }
      },
      {
        ...{ id: LOG_ID, name: 'lauf.log', src: srcOf(LOG_ID, 'bin'), mime: null },
        ...{ hash: sha256OfBytes(log), size: log.byteLength }
      }
    ]
  }
  const returned: ReturnSnapshot = {
    ...{ id: RETURN_ID, at: 1, ticket: ticket({ path, title: name }), returnedHash: 'h1' },
    action: { kind: 'return', task: name, selected: [] },
    ...{ original: null, notes: [], journal: [], chat: null, checks: [], independent: null, missing: ['chat'] },
    code: {
      ...{ worktree: WORKTREE, head: RETURNED_HEAD, files: [], open: [], accepted: [], complete: true }
    }
  }
  function save(profile: ReviewProfile, environment: AbsolutePath): void {
    const saved = [
      profile.capture(environment, assignment),
      'entries' in profile.evidence(environment, path, () => ({ entries: [evidence] })),
      profile.extras.choose(environment, scope, {
        ...{ path: `${name}.ts`, source: 'committed', stamp: 'c'.repeat(64), decision: 'accept' }
      }),
      'notes' in
        createReviewNotes(profile).change(
          environment,
          path,
          { kind: 'create', note: { kind: 'note', anchor: { kind: 'ticket' }, revision: 'r1', text: name } },
          'human'
        ),
      profile.documents.changeHistory(environment, path, (history) => {
        history.entries.push(returned)
        return true
      })
    ]
    if (saved.includes(false)) throw new Error(`Prüfung nicht gespeichert: ${saved.join()}`)
  }
  return { path, files, design, image, log, scope, save }
}

/** Git, das seit der Rückgabe `b.ts` geändert hat, und eine fertige unabhängige Prüfung. */
export const reviewSources = (): ReviewSources => ({
  returnSources: {
    git: {
      isMerged: async () => ({ value: true }),
      changedFiles: async () => ({ value: [{ path: 'b.ts' }] as never })
    },
    review: { accepted: async () => ({ value: [] }) },
    trees: {
      viewsOf: () => [{ path: WORKTREE }] as never,
      everyLinkedFolder: async () => [WORKTREE],
      details: async () => ({ ok: true, head: HEAD, uncommitted: [], files: [], fileCount: 0 }) as never,
      reviewDiff: async () => ({ reason: 'unreadable' }),
      reviewText: async () => ({ reason: 'unreadable' })
    },
    sessions: async () => []
  },
  automaticReview: {
    read: async () => ({ enabled: true, state: 'running', head: HEAD, report: null }),
    set: (_root, on) => ({ enabled: on })
  }
})

/** Eine Umgebung ohne Worktrees: Git liest sie, und an keinem Ticket hat die Arbeit begonnen. */
export function withoutWorktrees(): ReviewSources {
  const returnSources = reviewSources().returnSources!
  return {
    returnSources: {
      ...returnSources,
      trees: { ...returnSources.trees, viewsOf: () => [], everyLinkedFolder: async () => [] }
    }
  }
}
