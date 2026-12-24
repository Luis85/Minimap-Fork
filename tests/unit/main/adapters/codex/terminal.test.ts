import { describe, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { codexTerminal } from '@src/main/adapters/codex/terminal'
import type { LocateProgram } from '@src/main/ports/agent-cli'
import { CODEX as file, codexCalls } from '@tests/fakes/codex-calls'
import { noPrograms } from '@tests/fakes/programs'
import { CLI_CALL_STOPS } from '@src/shared/cli-calls/types'
import { directConformance } from '@tests/agent-providers/conformance'

const cwd = absolutePath('C:/Ein Projekt')
type Located = Awaited<ReturnType<LocateProgram>>
const settings = () => ({ enabled: true })

directConformance('Interaktives Codex-Terminal', (available) => ({
  instanceId: 'codex',
  terminal: codexTerminal(() => ({ enabled: available }), codexCalls())
}))

describe('Direktstart ohne Shell', () => {
  it.each([
    ['', undefined],
    ['  ', undefined],
    [' Bitte ändere die Größe 🛠️ ', ' Bitte ändere die Größe 🛠️ '],
    ['--help', '--help '],
    ['update', 'update '],
    ['-c x=y', '-c x=y'],
    ['& | %PATH% ^ " $HOME\nfoo', '& | %PATH% ^ " $HOME\nfoo'],
    ['\u001b[1mfett\r\nweiter\0', '[1mfett\nweiter']
  ])('übergibt %j als Daten', async (prompt, argument) => {
    const terminal = codexTerminal(settings, codexCalls({ environment: () => ({ CODEX_HOME: 'Profil' }) }))
    const reply = await terminal.launch(cwd, {}, prompt)
    expect(reply).toEqual({
      value: {
        file,
        args: argument === undefined ? [] : ['--', argument],
        env: { CODEX_HOME: 'Profil' },
        startMarker: null
      }
    })
  })

  it('lehnt einen Prompt über der Grenze ab, statt zu kürzen', async () => {
    const terminal = codexTerminal(settings, codexCalls())
    expect(await terminal.launch(cwd, {}, 'a '.repeat(50_000) + 'b')).toEqual({ reason: 'too-large' })
  })

  it.each(CLI_CALL_STOPS)('nennt den Grund %s des Startdiensts (cli-aufrufe/53)', async (reason) => {
    const prepare = async () => ({ reason })
    const terminal = codexTerminal(settings, { ...codexCalls(), prepare })
    expect(await terminal.launch(cwd, {})).toEqual({ reason })
  })

  it('legt Worktree und Zusatzvariablen des Nutzers über die Umgebung des Terminals (cli-aufrufe/52)', async () => {
    const stored = () => ({ env: [{ name: 'B', value: 'nutzer' }] })
    const environment = () => ({ PATH: 'bin', A: 'plattform', B: 'plattform' })
    const terminal = codexTerminal(settings, codexCalls({ stored, environment }))
    expect(await terminal.launch(cwd, {}, '', { A: 'worktree', B: 'worktree' })).toMatchObject({
      value: { env: { PATH: 'bin', A: 'worktree', B: 'nutzer' } }
    })
  })

  /** Die Programmsuche mit genau dieser Antwort. */
  const located = (locate: () => Promise<Located>) => codexCalls({ programs: { ...noPrograms, locate } })

  it('sperrt einen inzwischen deaktivierten Start und meldet das fehlende Programm', async () => {
    let enabled = true
    const locate = vi.fn(async () => {
      enabled = false
      return { file }
    })
    const terminal = codexTerminal(() => ({ enabled }), located(locate))
    expect(await terminal.launch(cwd, {})).toEqual({ reason: 'unavailable' })
    expect(await terminal.availability()).toEqual({ reason: 'unavailable' })
    expect(locate).toHaveBeenCalledOnce()
    expect(await codexTerminal(settings, codexCalls({ file: null })).launch(cwd, {})).toEqual({
      reason: 'not-installed'
    })
  })

  it('nimmt das Programm aus der Programmsuche, nur als codex.exe (cli-aufrufe/07)', async () => {
    const available = (found: Located) =>
      codexTerminal(
        settings,
        located(async () => found)
      ).availability()
    expect(await available({ file })).toEqual({ value: { models: [] } })
    for (const other of ['codex.exe', 'C:/test/codex.cmd']) {
      expect(await available({ file: other })).toEqual({ reason: 'program-incompatible' })
      const launched = await codexTerminal(settings, codexCalls({ file: other })).launch(cwd, {})
      expect(launched).toEqual({ reason: 'program-incompatible' })
    }
    expect(await available({ reason: 'program-missing' })).toEqual({ reason: 'not-installed' })
    expect(await available({ reason: 'program-incompatible' })).toEqual({ reason: 'program-incompatible' })
  })
})
