/** Wer an einem Ticket arbeitet und wer nur mit ihm verknüpft ist, über die echten Schreibwege (remote-control/536). */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonBoardSessions } from '@src/main/adapters/app-data/board-sessions'
import { linkedOnly } from '@src/main/workflow/linked-only'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { createSerially, type BoardWrite } from '@src/main/workflow/board'
import { createWorkflowReader } from '@src/main/workflow/read'
import { linkOnBoard, unlinkOnBoard } from '@src/main/workflow/session-links'
import { withBoardSessions } from '@src/main/workflow/board-sessions'
import { updateTicket, writeTicket } from '@src/main/workflow/write-ticket'
import { absolutePath, entryPath } from '@src/shared/brands'
import { sessionLookup, ticketSessionState } from '@src/shared/workflow/board'
import type { Change } from '@src/shared/workflow/apply-change'
import { defaultConfig } from '@src/shared/workflow/config'
import { ticketClaim } from '@src/shared/workflow/ticket-claim'
import { memoryAppData } from '@tests/fakes/app-data'
import { memoryFiles } from '@tests/fakes/memory-files'
import { sid } from '@tests/fakes/session-id'

const root = absolutePath('/env')
const path = '.scratch/chat/issues/01-eins.md'
const names = { inbox: 'E', clarify: 'K', ready: 'B', build: 'B', verify: 'N', closed: 'G' }
const text = (sessions = '') => `---\nstage: ready\n${sessions}---\n\n# 01: Eins\n\n**Status:** ready-for-agent\n`
const chat = sid('s1')
const byUser: Change = { kind: 'linkSession', sessionId: chat, linked: true }
const byStart: Change = { kind: 'linkSession', sessionId: chat }

let write: BoardWrite
function setup(there = text()) {
  const readWorkflow = createWorkflowReader()
  const sessions = jsonBoardSessions(memoryAppData().appData, 'posix')
  write = {
    state: { readWorkflow, serially: createSerially(), linked: linkedOnly(), sessions },
    files: memoryFiles({ [path]: there }),
    environmentPath: root,
    config: defaultConfig(names, 'P', 'F', 'B'),
    language: 'de'
  }
}
beforeEach(() => setup())

const inFiles = () => write.state.readWorkflow(write.files, root, '.scratch')
async function shown() {
  const { tickets } = withBoardSessions(await inFiles(), write.state.sessions!.of(root))
  return tickets[0]!
}
async function change(one: Change) {
  return updateTicket(write, entryPath(path), (await shown()).hash, one)
}
/** Was der Autopilot und „braucht dich“ aus dem Ticket lesen, während der Chat auf den Nutzer wartet. */
async function seen() {
  const find = sessionLookup([{ id: chat, status: 'needs-you' as const, location: 'app' as const }])
  const ticket = await shown()
  return { linked: ticket.sessions, claim: ticketClaim(ticket, find)?.reason, state: ticketSessionState(ticket, find) }
}
const WORKS = { linked: ['s1'], claim: 'live', state: 'needs-you' }
const LINKED = { linked: ['s1'], claim: undefined, state: 'none' }
const byAgent = async (working?: true) =>
  linkOnBoard(write, await inFiles(), [{ kind: 'ticket', id: 'chat/01', ...(working && { working }) }], chat)

describe('Sperre des Autopiloten und „braucht dich“', () => {
  it('gelten, wenn der Chat aus dem Ticket gestartet ist', async () => {
    expect(await change({ ...byStart, stage: 'build' })).toMatchObject({ kind: 'saved' })
    expect(await seen()).toEqual(WORKS)
  })

  it('gelten, wenn der Agent es ausdrücklich nennt, und sonst nicht', async () => {
    await byAgent()
    expect(await seen()).toEqual(LINKED)
    await byAgent(true)
    expect(await seen()).toEqual(WORKS)
  })

  it('gelten nicht, wenn der Nutzer das Ticket verknüpft, schon in der Antwort', async () => {
    expect(await change(byUser)).toMatchObject({ kind: 'saved', ticket: { sessions: ['s1'], onlyLinked: ['s1'] } })
    expect((await inFiles()).tickets[0]!.sessions).toEqual(['s1'])
    expect(await seen()).toEqual(LINKED)
  })

  it('gelten für den alten Bestand, in der Datei und in einer Zeile ohne das Feld', async () => {
    setup(text('sessions: ["s1"]\n'))
    expect(await seen()).toEqual(WORKS)
    setup()
    write.state.sessions!.link(root, [{ kind: 'ticket', id: 'chat/01', title: 'Eins', session: chat }])
    expect(await seen()).toEqual(WORKS)
  })
})

describe('Von einem zum anderen', () => {
  it('stuft der Nutzer nie herab, woran der Chat schon arbeitet', async () => {
    setup(text('sessions: ["s1"]\n'))
    await change(byUser)
    expect(await seen()).toEqual(WORKS)
    setup()
    await byAgent(true)
    await change(byUser)
    expect(await seen()).toEqual(WORKS)
  })

  it('auch nicht, was nur im Hauptordner steht, während das Board die Fassung im Worktree zeigt', async () => {
    setup(text('sessions: ["s1"]\n'))
    const copy = absolutePath('/env/wt')
    const [main, there] = [write.files, memoryFiles({ [path]: text() })]
    const at = (base: string) => (base === copy ? there : main)
    write.files = {
      ...main,
      readText: (base, ...more) => at(base).readText(base, ...more),
      update: ((base: never, ...more: [never, never]) => at(base).update(base, ...more)) as EnvironmentFiles['update']
    }
    await writeTicket(write, entryPath(path), undefined, byUser, copy)
    expect(write.state.sessions!.of(root)).toEqual([])
  })

  it('wird Arbeit, sobald der Agent es nennt oder ein Start aus dem Ticket kommt', async () => {
    await change(byUser)
    await byAgent(true)
    expect(await seen()).toEqual(WORKS)
    setup()
    await change(byUser)
    await change(byStart)
    expect(await seen()).toEqual(WORKS)
  })

  it('beginnt nach dem Lösen von vorn', async () => {
    await change(byUser)
    await unlinkOnBoard(write, await inFiles(), [{ kind: 'ticket', id: 'chat/01' }], [chat])
    expect(write.state.sessions!.of(root)).toEqual([])
    await change(byStart)
    expect(await seen()).toEqual(WORKS)
  })
})

describe('Lässt sich die Zeile nicht speichern', () => {
  it('sperrt eine Verknüpfung des Nutzers das Ticket, statt es offen zu lassen', async () => {
    vi.spyOn(write.state.sessions!, 'link').mockReturnValue(false)
    expect(await change(byUser)).toMatchObject({ kind: 'saved', ticket: { sessions: ['s1'] } })
    expect(await seen()).toEqual(WORKS)
  })

  it('gilt ein Start als nicht verknüpft, statt das Ticket für einen zweiten offen zu lassen', async () => {
    await change(byUser)
    vi.spyOn(write.state.sessions!, 'link').mockReturnValue(false)
    expect(await change(byStart)).toMatchObject({ kind: 'failed' })
  })
})
