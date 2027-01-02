/** Was das Register sofort und was es neben dem Hauptthread sichert (remote-control/542). */
import { describe, expect, it, vi } from 'vitest'
import { createSessionRegister } from '@src/main/sessions'
import { createSessionOwnership } from '@src/main/providers'
import type { SessionFile } from '@src/main/ports/session-file'
import type { StoredWrite } from '@src/main/ports/stored-content'
import { absolutePath, type SessionId } from '@src/shared/brands'
import { asObject } from '@src/shared/util/as-object'
import { session } from '@tests/unit/builders'
import { sid } from '@tests/fakes/session-id'

const root = absolutePath('/projekt')
const place = { environment: root, cwd: root }
const turn = () => new Promise((resolve) => setImmediate(resolve))

/** Eine Datei im Speicher, deren Sichern nebenher erst endet, wenn der Test die Platte freigibt. */
function setup() {
  let content: Record<string, unknown> | undefined
  const waiting: (() => void)[] = []
  const write = (next: Record<string, unknown> | undefined): StoredWrite => {
    if (!next) return { ok: false, reason: 'unchanged' }
    content = structuredClone(next)
    return { ok: true }
  }
  const file = {
    read: () => ({ ok: true as const, value: structuredClone(content) }),
    update: vi.fn<SessionFile['update']>((change) => write(change(structuredClone(content)))),
    updateBehind: vi.fn<NonNullable<SessionFile['updateBehind']>>(async (change) => {
      for (;;) {
        const base = content
        const next = change(structuredClone(base))
        if (!next) return write(next)
        await new Promise<void>((resolve) => waiting.push(resolve))
        if (base === content) return write(next)
      }
    })
  }
  const error = vi.fn()
  const open = () => createSessionRegister(file, { error })
  const disk = async () => {
    waiting.splice(0).forEach((done) => done())
    await turn()
  }
  const saved = (id: SessionId) => {
    const rows = asObject(asObject(content)['byEnvironment'])[root]
    return Array.isArray(rows) ? rows.map(asObject).find((row) => row['id'] === id) : undefined
  }
  return { file, open, book: open(), disk, saved, error }
}
const found = (id: string, status: 'running' | 'ended' = 'running') =>
  session({ id, kind: 'terminal', cwd: root, status, title: id })

describe('Sichern des Registers', () => {
  it('wartet beim Anhängen von siebzehn gefundenen Sessions nie auf die Platte', async () => {
    const { file, book, disk, saved } = setup()
    const ids = Array.from({ length: 17 }, (_, index) => `s${index}`)
    for (const id of ids) book.project(root, found(id))
    await turn()
    const ownership = createSessionOwnership(book)
    for (const id of ids) {
      ownership.reserve(sid(id), 'terminal')
      await Promise.resolve()
    }
    expect(file.update).not.toHaveBeenCalled()
    await disk()
    await disk()
    expect(file.update).not.toHaveBeenCalled()
    // Was während des ersten Sicherns dazukam, geht in einem zweiten zusammen hinaus.
    expect(file.updateBehind).toHaveBeenCalledTimes(2)
    for (const id of ids) expect(saved(sid(id))).toMatchObject({ writer: { by: 'terminal' }, lifecycle: 'live' })
  })

  it('sichert eigene Starts, Chats und Kennungen noch in derselben Runde', async () => {
    const { file, book, saved } = setup()
    book.background(sid('eigen'), root, root)
    await Promise.resolve()
    expect(saved(sid('eigen'))).toMatchObject({ own: true, lifecycle: 'live' })
    const chat = book.start({ place, provider: 'claude', kind: 'native', holder: 'core', own: true })
    await Promise.resolve()
    createSessionOwnership(book).reserve(chat.id, 'owner:1')
    await Promise.resolve()
    expect(saved(chat.id)).toMatchObject({ writer: { by: 'owner:1' } })
    book.moved(sid('eigen'), sid('nach-clear'))
    await Promise.resolve()
    expect(saved(sid('eigen'))).toMatchObject({ backend: { handles: ['eigen', 'nach-clear'] } })
    const shell = book.terminal({
      terminalId: 't1',
      environment: root,
      cwd: root,
      provider: 'x',
      kind: 'shell',
      owner: 'w'
    })
    await Promise.resolve()
    expect(file.updateBehind).not.toHaveBeenCalled()
    shell.end('ended')
  })

  it('nimmt Beobachtetes mit, sobald etwas nicht warten darf, und schreibt danach nichts Altes darüber', async () => {
    const { book, disk, saved, error } = setup()
    book.project(root, found('fremd'))
    await turn()
    book.background(sid('eigen'), root, root)
    await Promise.resolve()
    expect(saved(sid('fremd'))).toBeDefined()
    expect(saved(sid('eigen'))).toBeDefined()
    await disk()
    expect(saved(sid('eigen'))).toMatchObject({ own: true })
    expect(error).not.toHaveBeenCalled()
  })

  it('behält eine Änderung während des Sicherns für das nächste', async () => {
    const { book, disk, saved } = setup()
    book.project(root, found('fremd'))
    await turn()
    book.project(root, { ...found('fremd'), title: 'neu' })
    await disk()
    expect(saved(sid('fremd'))).toMatchObject({ title: 'fremd' })
    await disk()
    expect(saved(sid('fremd'))).toMatchObject({ title: 'neu' })
  })

  it('bringt eine währenddessen gelöschte Session nicht zurück', async () => {
    const { book, disk, saved } = setup()
    book.project(root, found('fremd'))
    await turn()
    book.forget(sid('fremd'))
    await disk()
    await disk()
    expect(saved(sid('fremd'))).toBeUndefined()
  })

  it('sichert beim Beenden, was noch aussteht', async () => {
    const { book, saved, disk } = setup()
    book.project(root, found('fremd'))
    await turn()
    expect(saved(sid('fremd'))).toBeUndefined()
    book.shutdown()
    expect(saved(sid('fremd'))).toBeDefined()
    await disk()
  })

  it('kennt nach einem Absturz vor dem Sichern dieselbe Session wieder frei', async () => {
    const { book, open } = setup()
    book.project(root, found('fremd'))
    await turn()
    createSessionOwnership(book).reserve(sid('fremd'), 'terminal')
    await turn()
    // Der Absturz: Ein neuer Kern liest die Datei, das Sichern kam nie zu Ende.
    const next = open()
    next.project(root, found('fremd'))
    expect(next.get(sid('fremd'))).toMatchObject({ own: false, lifecycle: 'live', writer: null })
    expect(createSessionOwnership(next).reserve(sid('fremd'), 'terminal')).toBeDefined()
  })
})
