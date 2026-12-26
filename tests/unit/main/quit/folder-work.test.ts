/** Ob in einem gelöschten Ordner ohne Fenster noch etwas arbeitet (agenten-zugriff/47): je Art von Arbeit ein Fall. */
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { worksInFolder } from '@src/main/quit'
import { absolutePath } from '@src/shared/brands'
import { pathPlatformFor } from '@src/shared/path-containment'
import type { Session } from '@src/shared/session'

type Parts = Parameters<typeof worksInFolder>[0]
type Inside = (path: string) => boolean

const FOLDER = absolutePath(resolve('/projekt'))
const WITHIN = resolve('/projekt/paket')
const BESIDE = resolve('/projekt-zwei')
const session = (over: Partial<Session> = {}) =>
  ({ id: 's1', status: 'running', location: 'background', archived: false, ...over }) as Session

/** Ohne Angabe arbeitet nichts. */
function setup(
  over: {
    terminals?: object
    sessions?: object
    native?: (inside: Inside) => boolean
    extensions?: number
    jobs?: number
  } = {}
) {
  const environmentSessions = vi.fn(async (): Promise<Session[]> => [])
  const parts = {
    sessions: {
      ...{ environmentSessions, statusKnown: () => true, asksStatus: () => true, unlistedAccounts: () => [] },
      statusGaps: () => ({ unanswered: new Set(), open: new Set(), unreadable: new Set(), causes: new Map() }),
      ...over.sessions
    },
    terminals: {
      ...{ anyStopping: () => false, isDirectTerminal: () => false, isStartingAt: () => false },
      ...{ directTerminalsIn: () => [], hasShellsIn: () => false },
      ...over.terminals
    },
    nativeSessions: { inFolders: { runningIn: (inside: Inside) => (over.native?.(inside) ? 1 : 0) } },
    contributions: { running: () => over.extensions ?? 0 },
    workflowJobs: () => over.jobs ?? 0,
    claudeOn: () => true,
    log: { error: vi.fn() },
    pathPlatform: pathPlatformFor(process.platform)
  } as unknown as Parts
  return { works: () => worksInFolder(parts, FOLDER), environmentSessions }
}

describe('Arbeit in einem Ordner ohne Fenster', () => {
  it('nichts: Der Ordner darf schließen; gefragt sind nur seine Sessions, frisch', async () => {
    const { works, environmentSessions } = setup()
    expect(await works()).toBe(false)
    expect(environmentSessions).toHaveBeenCalledWith(FOLDER, { fresh: true })
  })

  it.each<[string, Parameters<typeof setup>[0]]>([
    ['eine laufende Session', { sessions: { environmentSessions: async () => [session()] } }],
    [
      'eine Session mit unbekanntem Status',
      {
        sessions: {
          statusKnown: () => false,
          environmentSessions: async () => [session({ status: undefined, location: undefined })]
        }
      }
    ],
    [
      'Sessions, die sich nicht lesen lassen',
      {
        sessions: {
          environmentSessions: async () => {
            throw new Error('kaputt')
          }
        }
      }
    ],
    ['eine Session, die gerade endet', { terminals: { anyStopping: () => true } }],
    ['eine Session, die dort startet', { terminals: { isStartingAt: (inside: Inside) => inside(WITHIN) } }],
    [
      'ein Agent direkt im Terminal',
      { terminals: { directTerminalsIn: (inside: Inside) => (inside(WITHIN) ? ['s1'] : []) } }
    ],
    ['eine Shell', { terminals: { hasShellsIn: (inside: Inside) => inside(FOLDER) } }],
    ['ein nativer Lauf', { native: (inside) => inside(WITHIN) }],
    ['Arbeit einer Erweiterung', { extensions: 1 }],
    ['ein Auftrag eines Workflows', { jobs: 1 }]
  ])('%s: Er bleibt offen', async (_case, over) => {
    expect(await setup(over).works()).toBe(true)
  })

  it('beendete Sessions und Arbeit in einem Ordner daneben zählen nicht', async () => {
    const { works } = setup({
      sessions: { environmentSessions: async () => [session({ status: undefined, location: 'background' })] },
      terminals: {
        isStartingAt: (inside: Inside) => inside(BESIDE),
        hasShellsIn: (inside: Inside) => inside(BESIDE)
      }
    })
    expect(await works()).toBe(false)
  })
})
