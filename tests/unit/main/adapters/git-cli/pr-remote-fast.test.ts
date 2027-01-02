import { describe, expect, it, vi } from 'vitest'
import { head, base, root, entry, setup } from './pr-remote.testutil'

describe('Schnelles Nachladen (remote-control/350)', () => {
  const asked = (gh: Awaited<ReturnType<typeof setup>>['gh']) => gh.mock.calls.map(([args]) => args[3]!)
  it('fragt Prüfungen, Diskussion und Konto schon neben dem Pull Request und keines davon doppelt', async () => {
    let arrive: (value: unknown) => void = () => {}
    const row = new Promise<unknown>((resolve) => (arrive = resolve))
    let held = false
    const { git, pr, gh } = await setup((path) => (held && path === root + '/pulls/1' ? row : undefined))
    held = true
    gh.mockClear()
    const reading = git.inspect('env', pr)
    const early = ['/check-runs', '/status', '/issues/1/comments', '/pulls/1/comments', 'user']
    await vi.waitFor(() => expect(early.filter((part) => asked(gh).some((path) => path.includes(part)))).toEqual(early))
    held = false
    arrive(entry(1))
    expect(await reading).toMatchObject({ value: { checksPassed: true, comments: ['Kim · Feedback'] } })
    const once = asked(gh).filter((path) => path !== root + '/pulls/1')
    expect(new Set(once).size).toBe(once.length)
  })
  it('zeigt die Prüfungen des neuen Stands, wenn seit dem letzten Abgleich gepusht wurde', async () => {
    const { git, pr } = await setup()
    const old = { ...pr, platform: { ...pr.platform!, head: 'c'.repeat(40) } }
    expect(await git.inspect('env', old)).toMatchObject({ value: { head, checks: [{ name: 'CI', state: 'passed' }] } })
  })
  it('setzt nur eine Prüfsumme in eine Adresse: Der Commit kann aus einer Datei des Projekts stammen', async () => {
    const { git, pr, gh } = await setup()
    gh.mockClear()
    const forged = { ...pr, platform: { ...pr.platform!, head: '../../../user/repos?x=' } }
    expect(await git.inspect('env', forged)).toMatchObject({ value: { head, checksPassed: true } })
    expect(asked(gh).filter((path) => path.includes('user/repos'))).toEqual([])
  })
  it('holt die Diskussion einmal neu, wenn seit ihrer ersten Seite ein Kommentar dazukam', async () => {
    let pages = 0
    const { git, pr } = await setup((path) => (path.includes('/issues/1/comments') && ++pages === 1 ? [] : undefined))
    expect(await git.inspect('env', pr)).toMatchObject({ value: { checksPassed: true, comments: ['Kim · Feedback'] } })
    expect(pages).toBe(2)
  })
  it('vergleicht auf dem Rechner, wenn beide Commits dort liegen, auch ohne den Branch', async () => {
    const { git, pr, gh } = await setup(undefined, (args) => {
      if (args.includes('diff')) return args.includes(base + '...' + head) ? 'diff --git a/file b/file\n' : undefined
      return args.includes('log') ? 'aaaaaaaa Nachricht\n' : undefined
    })
    const read = await git.inspect('env', pr)
    expect(read).toMatchObject({
      value: { diff: 'diff --git a/file b/file\n', commits: ['aaaaaaaa Nachricht'], dirty: false }
    })
    expect(asked(gh).some((path) => path.includes('/files'))).toBe(false)
  })
})
