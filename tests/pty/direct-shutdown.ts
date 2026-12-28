import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, vi } from 'vitest'
import { terminalDrain } from '@src/main/app/quit-drain'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { PtyPort } from '@src/main/ports/pty'
import { createSessionOwnership } from '@src/main/providers'
import { createSessionRegister } from '@src/main/sessions'
import { createTerminals } from '@src/main/terminal'
import { absolutePath } from '@src/shared/brands'
import { fakePage } from '@tests/fakes/connection'
import { sid } from '@tests/fakes/session-id'

// Das Kind läuft wie ein Job in einer eigenen Prozessgruppe am selben Terminal.
// Erst nach Fensterschluss bestätigt die Shell, dass sie das Kind noch erreicht.
const agent = `
  set -m
  trap '' HUP TERM
  sleep 60 &
  child=$!
  printf '%s %s\\n' "$$" "$child" > pids
  while [ ! -f closed ]; do sleep 0.1; done
  kill -0 "$child" && touch detached
  wait
`

function runningPids(cwd: string) {
  const file = join(cwd, 'pids')
  if (!existsSync(file)) return []
  const pair = /^(\d+) (\d+)\n$/.exec(readFileSync(file, 'utf8'))
  return pair ? [Number(pair[1]), Number(pair[2])] : []
}

export async function directShutdown(pty: PtyPort, alive: (pid: number) => boolean) {
  const cwd = absolutePath(realpathSync(mkdtempSync(join(tmpdir(), 'minimap direct '))))
  const book = createSessionRegister(
    { read: () => ({ ok: true, value: undefined }), update: () => ({ ok: true }) },
    { error: vi.fn() }
  )
  const scopes = createConnectionScopes(vi.fn())
  const page = fakePage(1)
  const id = sid('direct')
  const command = { file: '/bin/sh', args: ['-c', agent], env: { PATH: '/usr/bin:/bin' }, startMarker: null }
  const terminals = createTerminals({
    ownership: createSessionOwnership(book),
    trackSession: book.terminal,
    runtimeEnvironment: () => cwd,
    scopeOf: scopes.scopeOf,
    pty,
    log: { info: vi.fn() },
    attachSession: () => command
  })
  try {
    terminals.beginStart(page, cwd, 'posix')({ id, direct: true, directCommand: { command, cwd } })
    const attached = await terminals.attachSession(id, { cols: 100, rows: 30 }, page, {
      environment: cwd,
      connection: '11c32579-2b7c-42d7-9e97-181c3100ec84',
      lookUp: async () => undefined,
      check: async () => ({ id, command, cwd })
    })
    expect(attached).toMatchObject({ ok: true, attached: true })
    await vi.waitFor(() => expect(runningPids(cwd)).toHaveLength(2), { timeout: 5000 })
    const pids = runningPids(cwd)
    page.close()
    scopes.endScopeOf(page)
    writeFileSync(join(cwd, 'closed'), '')
    await vi.waitFor(() => expect(existsSync(join(cwd, 'detached'))).toBe(true), { timeout: 5000 })
    expect(book.get(id)).toMatchObject({ holder: 'core', lifecycle: 'detached', observers: [] })
    expect(pids.map(alive)).toEqual([true, true])

    // Auch nach abgelaufener Wartefrist muss shutdown beide Prozesse erreichen.
    const drain = terminalDrain({
      pty,
      detachAll: terminals.detachAllTerminals,
      pendingExits: terminals.pendingTerminalExits,
      waitMs: 0
    })
    drain.detach()
    await drain.settled()
    pty.shutdown()
    await vi.waitFor(() => expect(pids.map(alive)).toEqual([false, false]), { timeout: 1000 })
    expect(book.get(id)).toMatchObject({ lifecycle: 'unclear', reason: 'connection-lost' })
  } finally {
    scopes.dispose()
    pty.shutdown()
    for (const pid of runningPids(cwd)) {
      if (!alive(pid)) continue
      try {
        process.kill(pid, 'SIGKILL')
      } catch {
        // Zwischen Prüfung und Signal schon beendet.
      }
    }
    book.dispose()
    rmSync(cwd, { force: true, recursive: true })
  }
}
