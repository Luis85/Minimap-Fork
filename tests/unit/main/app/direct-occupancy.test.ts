import { expect, it, vi } from 'vitest'
import { createSessionOwnership } from '@src/main/providers'
import { nativeOccupancy } from '@src/main/app/native-lifecycle'
import { createSessionRegister } from '@src/main/sessions'
import { absolutePath } from '@src/shared/brands'
import { sessionsWithFakes } from '@tests/fakes/sessions'
import { sid } from '@tests/fakes/session-id'

it('hält Gemini zwischen der Leihe und der ersten Liste auch für eine ältere Belegungsabfrage gesperrt', async () => {
  const root = absolutePath('/repo')
  const id = sid('gemini-workflow')
  const book = createSessionRegister(
    { read: () => ({ ok: true, value: undefined }), update: () => ({ ok: true }) },
    { error: vi.fn() }
  )
  const hidden = new Set<typeof id>()
  const { sessions } = sessionsWithFakes(undefined, undefined, {
    sessionRegister: book,
    pluginSessions: async () => hidden
  })
  const occupied = nativeOccupancy(
    'posix',
    () => sessions,
    {
      isStartingIn: () => false,
      isResuming: () => false,
      isStopping: () => false
    },
    undefined,
    book
  )
  try {
    const before = await occupied(root)
    expect(before(root)).toBe(false)
    const lease = createSessionOwnership(book).reserve(id, 'terminal')
    expect(lease).toBeDefined()
    const pty = book.terminal({
      handle: id,
      terminalId: 'pty',
      kind: 'terminal',
      environment: root,
      cwd: root,
      owner: 'window',
      provider: 'gemini'
    })
    expect(before(root)).toBe('blocked')
    pty.live()
    for (const kind of ['workflow', 'automatic', 'git', 'terminal'] as const) {
      expect(before(root, { kind })).toBe('blocked')
    }
    expect(before('/elsewhere')).toBe(false)
    const current = await occupied(root)
    expect(current(root)).toMatchObject({ ids: [id] })
    expect(current(root, { kind: 'terminal', reuse: id })).toBe(false)
    pty.observe(undefined)
    expect((await occupied(root))(root)).toMatchObject({ ids: [id] })
    hidden.add(id)
    expect((await occupied(root))(root)).toBe('blocked')
    hidden.clear()
    pty.end('unknown')
    expect(current(root)).toBe('blocked')
    expect((await occupied(root))(root)).toBe('blocked')
    lease!.release(true)
    expect((await occupied(root))(root)).toBe(false)
  } finally {
    sessions.dispose()
    book.dispose()
  }
})
