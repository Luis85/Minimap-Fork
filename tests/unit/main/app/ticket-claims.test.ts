import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { createTicketClaims, workflowTicketClaim } from '@src/main/app/ticket-claims'
import type { Disposable } from '@src/main/ports/disposable'
import type { TicketHeld } from '@src/main/ports/ticket-claims'
import { createWorkflowRuns } from '@src/main/workflows'
import { absolutePath } from '@src/shared/brands'
import { definition, ok } from '../workflows/triggers/trigger-harness'

/** Die gemeinsame Reservierung je Ticket (workflows/28): reservieren, ablehnen, freigeben. */

const root = absolutePath('/a')
const path = '.scratch/f/issues/01-t.md'
const held = { reason: 'held' }

let directory = ''
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'ticket-claims-'))
})
afterEach(() => rmSync(directory, { recursive: true, force: true }))

const profile = () => jsonWorkflows(createAppData((name) => join(directory, name)))
const granted = (claim: Disposable | TicketHeld): Disposable => {
  if ('reason' in claim) throw new Error(claim.reason)
  return claim
}

describe('createTicketClaims', () => {
  it('lehnt den zweiten Anspruch ab, bis der erste freigibt', () => {
    const claims = createTicketClaims(profile(), 'posix')
    const first = granted(claims.claim(root, path))
    expect(claims.claim(root, path)).toEqual(held)
    expect(claims.claim(root, `./${path}`)).toEqual(held)
    first.dispose()
    const second = granted(claims.claim(root, path))
    // Ein verspätetes zweites Freigeben löst nicht die Reservierung des Nächsten.
    first.dispose()
    expect(claims.claim(root, path)).toEqual(held)
    second.dispose()
  })

  it('trennt Tickets und Umgebungen', () => {
    const claims = createTicketClaims(profile(), 'posix')
    granted(claims.claim(root, path))
    granted(claims.claim(root, '.scratch/f/issues/02-t.md'))
    granted(claims.claim(absolutePath('/b'), path))
  })

  it('erkennt denselben Ordner unter Windows in anderer Schreibung', () => {
    const claims = createTicketClaims(profile(), 'win32')
    granted(claims.claim(absolutePath('C:\\Repo'), path))
    expect(claims.claim(absolutePath('c:/repo'), path.replaceAll('/', '\\'))).toEqual(held)
  })

  it('hält das Ticket mit dem Workflow-Lauf, auch nach einem Neustart, bis der Lauf endet', () => {
    const runs = createWorkflowRuns(profile(), root)
    ok(runs.start(definition({ kind: 'ticket', path }), 'run-1'))
    const claims = createTicketClaims(profile(), 'posix')
    expect(claims.claim(root, path)).toEqual(held)
    granted(claims.claim(absolutePath('/b'), path)).dispose()
    const { run } = ok(runs.get('run-1'))
    const revision = run.checkpoints.at(-1)!.state.revision
    ok(runs.apply({ kind: 'stop', runId: 'run-1', revision }, run.checkpoints.length))
    granted(claims.claim(root, path))
  })

  it('hält kein Ticket für einen Lauf mit anderem Auslöser', () => {
    ok(createWorkflowRuns(profile(), root).start(definition({ kind: 'file', path }), 'run-1'))
    granted(createTicketClaims(profile(), 'posix').claim(root, path))
  })

  it('hält das Ticket, solange das Laufjournal nicht lesbar ist', () => {
    const data = profile()
    const unreadable = { ...data, runs: { ...data.runs, read: () => ({ reason: 'corrupt' as const }) } }
    expect(createTicketClaims(unreadable, 'posix').claim(root, path)).toEqual(held)
  })
})

describe('workflowTicketClaim', () => {
  it('gibt die Reservierung zurück, wenn der Autopilot oder eine Session das Ticket hält', async () => {
    const claims = createTicketClaims(profile(), 'posix')
    const ticketHeld = vi.fn(async () => true)
    const claim = workflowTicketClaim(claims, { ticketHeld })
    expect(await claim(root, path)).toEqual(held)
    ticketHeld.mockRejectedValueOnce(new Error('Sessions nicht lesbar'))
    expect(await claim(root, path)).toEqual(held)
    ticketHeld.mockResolvedValue(false)
    granted(await claim(root, path))
    expect(claims.claim(root, path)).toEqual(held)
  })
})
