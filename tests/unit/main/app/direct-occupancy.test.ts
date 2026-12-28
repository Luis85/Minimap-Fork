import { expect, it, vi } from 'vitest'
import { createNativeFolders } from '@src/main/git'
import { createSessionOwnership } from '@src/main/providers'
import { nativeOccupancy } from '@src/main/app/native-lifecycle'
import { createSessionRegister } from '@src/main/sessions'
import { absolutePath } from '@src/shared/brands'
import { sessionsWithFakes } from '@tests/fakes/sessions'
import { sid } from '@tests/fakes/session-id'

it.each(['gemini', 'codex'])(
  'sperrt den Ordner bis zur ersten Liste auch bei einer älteren Belegungsabfrage (%s)',
  async (provider) => {
    const root = absolutePath('/repo')
    const id = sid(provider + '-workflow')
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
      const folders = createNativeFolders({
        platform: 'posix',
        linked: async () => [],
        realPath: async (path) => path,
        directoryId: async (path) => path,
        reserve: () => ({ dispose: vi.fn() }),
        occupied: async () => before
      })
      const step = () => folders.claimWriter(root, root, { kind: 'workflow' })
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
        provider
      })
      expect(before(root)).toBe('blocked')
      expect(await step()).toEqual({ reason: 'busy' })
      pty.live()
      expect(await step()).toEqual({ reason: 'busy' })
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
      const next = await step()
      expect(next).toHaveProperty('value')
      if ('value' in next) next.value.dispose()
    } finally {
      sessions.dispose()
      book.dispose()
    }
  }
)

it.each(['gemini', 'codex'])('gibt den Ordner beim Prozessende vor der ersten Liste frei (%s)', async (provider) => {
  const root = absolutePath('/repo')
  const book = createSessionRegister(
    { read: () => ({ ok: true, value: undefined }), update: () => ({ ok: true }) },
    { error: vi.fn() }
  )
  const occupied = nativeOccupancy(
    'posix',
    () => ({ environmentSessions: async () => [] }),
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
    const pty = book.terminal({
      handle: sid('kurz'),
      terminalId: 'pty',
      kind: 'terminal',
      environment: root,
      cwd: root,
      owner: 'window',
      provider
    })
    expect(before(root)).toBe('blocked')
    pty.end('ended')
    expect(before(root)).toBe(false)
  } finally {
    book.dispose()
  }
})
