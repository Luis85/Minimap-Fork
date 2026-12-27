/** Woran `claude agents` scheitert (agenten-zugriff/68): je Fall eine Art, nie aus dem Text, und keine Ausgabe in der Meldung. */
import { expect, it } from 'vitest'
import { claudeCli } from '@src/main/adapters/claude-cli'
import type { PlatformId } from '@src/main/ports/host-platform'
import type { ShellResult } from '@src/main/ports/claude-cli'
import { Failed, failureOf, ProcessTimedOut, type FailureKind } from '@src/shared/failure'
import { cliCallsOn } from '@tests/fakes/cli-calls'

const SECRET = '/Users/alice/geheim'
const exits =
  (exitCode: number, stdout = SECRET) =>
  async (): Promise<ShellResult> => ({
    ...{ stdout, stderr: SECRET, exitCode }
  })
const throws = (error: Error) => () => Promise.reject(error)

it.each<[string, () => Promise<ShellResult>, FailureKind, FailureKind]>([
  ['126', exits(126), 'not-started', 'answer-unreadable'],
  ['127', exits(127), 'not-started', 'answer-unreadable'],
  ['ein anderer Exitcode', exits(1), 'answer-unreadable', 'answer-unreadable'],
  ['kein JSON', exits(0), 'answer-unreadable', 'answer-unreadable'],
  ['keine Liste', exits(0, '{}'), 'answer-unreadable', 'answer-unreadable'],
  ['Zeitgrenze', throws(new ProcessTimedOut('Zeit')), 'timed-out', 'timed-out'],
  ['nicht gestartet', throws(new Failed('not-started', 'x')), 'not-started', 'not-started'],
  // Der Text allein sagt nichts.
  ['ein Fehler ohne Art', throws(new Error('Zeitlimit für Claude Code überschritten.')), 'unexpected', 'unexpected']
])('%s', async (_case, runClaude, unix, windows) => {
  for (const [platform, kind] of [
    ['darwin', unix],
    ['linux', unix],
    ['win32', windows]
  ] satisfies [PlatformId, FailureKind][]) {
    const error: unknown = await claudeCli(cliCallsOn({ runClaude }), platform)
      .listAgents()
      .catch((caught: unknown) => caught)
    expect(failureOf(error).kind, platform).toBe(kind)
    expect(failureOf(error).message).not.toContain(SECRET)
  }
})

it('ein Start im Hintergrund, der seine Zeitgrenze überschreitet, bleibt unklar', async () => {
  const cli = claudeCli(cliCallsOn({ runClaude: throws(new ProcessTimedOut('Zeit')) }), 'linux')
  expect(await cli.startInBackground({ folder: '' }, '/projekt')).toMatchObject({ failure: { kind: 'unexpected' } })
})
