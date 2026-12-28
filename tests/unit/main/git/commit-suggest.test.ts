import { describe, expect, it, vi } from 'vitest'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { commitTurns } from '@src/main/sessions'
import { targets } from '@src/shared/provider-settings'
import { createCommitSuggest as createWithCalls } from '@src/main/git/commit-suggest'
import type { ClaudeProcess } from '@src/main/ports/claude-cli'
import { cliCallsOver } from '@tests/fakes/cli-calls'
import type { AgentCliResult } from '@src/main/ports/agent-cli'
import type { ClaudePrintOptions } from '@src/main/ports/claude-cli'
import type { GitFiles } from '@src/main/ports/git-files'
import type { DataFolder } from '@src/main/ports/data-folder'
import { CREDENTIAL_FILES } from '@src/shared/credential-files'
import { credentialList } from '@src/shared/credential-list'
import { absolutePath } from '@src/shared/brands'
import { fakeGitCli, gitOutput } from '@tests/fakes/git-cli'

const repoFiles: GitFiles = {
  kind: async (at) => (at === '/repo/.git' ? 'directory' : undefined),
  readText: async () => undefined
}

const worktreeFiles: GitFiles = {
  kind: async (at) => (at === '/wt/.git' ? 'file' : undefined),
  readText: async () => 'gitdir: /repo/.git/worktrees/wt\n'
}

/** Der echte Startdienst über `print` (`claude -p`), wie ihn der Zusammenbau gibt (cli-aufrufe/03). */
type Parts = Omit<Parameters<typeof createWithCalls>[0], 'commitTurns'> & {
  print?: ClaudeProcess['printClaude']
  now?: () => number
  timeoutMs?: number
}
const createCommitSuggest = ({ print, now = Date.now, timeoutMs = 60_000, ...parts }: Parts) =>
  createWithCalls({
    ...parts,
    commitTurns: print
      ? commitTurns(
          undefined,
          cliCallsOver(print),
          { of: () => targets.background.instanceId, stopIn: () => undefined },
          () => undefined,
          { now, timeoutMs }
        )
      : () => undefined
  })

const SAMPLE_DIFF = 'diff --git a/a.ts b/a.ts\n+export const ok = true\n'

describe('createCommitSuggest (git-integration/07)', () => {
  it('liest bei einem relativen Checkout keinen Diff und startet keinen Turn', async () => {
    const stagedDiff = vi.fn()
    const turn = vi.fn()
    const suggest = createWithCalls({
      cli: { stagedDiff },
      files: { ...repoFiles, kind: async () => 'directory' },
      commitTurns: () => turn,
      platform: 'posix',
      promptText: catalogueTexts('de')
    })
    expect(await suggest.start(absolutePath('relativ')).done).toEqual({ ok: false, reason: 'no-repo' })
    expect(stagedDiff).not.toHaveBeenCalled()
    expect(turn).not.toHaveBeenCalled()
  })

  it('nennt ein im Projekt ausgeschaltetes Standardkonto als Grund und liest keinen Diff (mehrere-konten/18)', async () => {
    const cli = fakeGitCli({ stagedDiff: gitOutput(SAMPLE_DIFF) })
    const calls = () => ({ reason: 'account-off' as const })
    const suggest = createWithCalls({
      ...{ cli, files: repoFiles, commitTurns: calls, platform: 'posix', promptText: catalogueTexts('de') }
    })
    expect(await suggest.start(absolutePath('/repo')).done).toEqual({ ok: false, reason: 'account-off' })
  })
  it('gibt den Inhalt einer Datei mit Zugangsdaten nicht an das Modell, nur ihren Namen (agenten-zugriff/73)', async () => {
    let sent = ''
    const isCredential = credentialList(CREDENTIAL_FILES).isListed
    const dataFolder = { credentialNames: () => isCredential } as unknown as DataFolder
    const listed = 'diff --git a/.env b/.env\nindex 1..2 100644\n--- a/.env\n+++ b/.env\n@@ -1 +1 @@\n+TOKEN=GEHEIM\n'
    const suggest = createCommitSuggest({
      cli: fakeGitCli({ stagedDiff: gitOutput(listed + SAMPLE_DIFF) }),
      files: { ...repoFiles, dataFolder },
      print: async (_args, options, stdout) => {
        sent = String(options.stdin)
        stdout('Werte')
        return { exitCode: 0, stderr: '' }
      },
      ...{ platform: 'posix', promptText: catalogueTexts('de') }
    })
    expect(await suggest.start(absolutePath('/repo')).done).toEqual({ ok: true, message: 'Werte' })
    expect(sent).toContain('diff --git a/.env b/.env')
    expect(sent).toContain(SAMPLE_DIFF)
    expect(sent).not.toContain('GEHEIM')
  })
  it('liest den vorgemerkten Diff, ruft claude -p auf und liefert die bereinigte Nachricht', async () => {
    const calls: { args: readonly string[]; options: ClaudePrintOptions }[] = []
    const suggest = createCommitSuggest({
      cli: fakeGitCli({ stagedDiff: gitOutput(SAMPLE_DIFF) }),
      files: repoFiles,
      print: async (args, options, stdout) => {
        calls.push({ args, options })
        stdout('```\nGit-Leiste: Vorschlag ergänzt\n```\n')
        return { exitCode: 0, stderr: '' }
      },
      platform: 'posix',
      promptText: catalogueTexts('en'),
      now: () => 10_000,
      timeoutMs: 30_000
    })

    const result = await suggest.start(absolutePath('/repo')).done
    expect(result).toEqual({ ok: true, message: 'Git-Leiste: Vorschlag ergänzt' })
    expect(calls).toHaveLength(1)
    expect(calls[0]!.args).toEqual(['-p', '--no-session-persistence'])
    expect(calls[0]!.options.cwd).toBe('/repo')
    expect(calls[0]!.options.stdin).toContain(SAMPLE_DIFF)
    expect(calls[0]!.options.deadline).toBe(40_000)
  })

  it('meldet claude-missing, wenn print fehlt oder claude nicht installiert ist', async () => {
    const withoutPrint = createCommitSuggest({
      cli: fakeGitCli({ stagedDiff: gitOutput(SAMPLE_DIFF) }),
      files: repoFiles,
      print: undefined,
      platform: 'posix',
      promptText: catalogueTexts('en')
    })
    expect(await withoutPrint.start(absolutePath('/repo')).done).toEqual({ ok: false, reason: 'claude-missing' })

    const notInstalled = createCommitSuggest({
      cli: fakeGitCli({ stagedDiff: gitOutput(SAMPLE_DIFF) }),
      files: repoFiles,
      print: async () => ({ reason: 'not-installed' }),
      platform: 'posix',
      promptText: catalogueTexts('en')
    })
    expect(await notInstalled.start(absolutePath('/repo')).done).toEqual({ ok: false, reason: 'claude-missing' })
  })

  it('meldet no-repo außerhalb eines Repos und worktree in einem Worktree', async () => {
    const print = vi.fn<NonNullable<Parameters<typeof createCommitSuggest>[0]['print']>>()
    const noRepo = createCommitSuggest({
      cli: fakeGitCli({ stagedDiff: gitOutput(SAMPLE_DIFF) }),
      files: { kind: async () => undefined, readText: async () => undefined },
      print,
      platform: 'posix',
      promptText: catalogueTexts('en')
    })
    expect(await noRepo.start(absolutePath('/kein-repo')).done).toEqual({ ok: false, reason: 'no-repo' })

    const inWorktree = createCommitSuggest({
      cli: fakeGitCli({ stagedDiff: gitOutput(SAMPLE_DIFF) }),
      files: worktreeFiles,
      print,
      platform: 'posix',
      promptText: catalogueTexts('en')
    })
    expect(await inWorktree.start(absolutePath('/wt')).done).toEqual({ ok: false, reason: 'worktree' })
    expect(print).not.toHaveBeenCalled()
  })

  it('meldet nothing-staged, wenn nichts vorgemerkt ist, ohne claude zu starten', async () => {
    const print = vi.fn<NonNullable<Parameters<typeof createCommitSuggest>[0]['print']>>()
    const suggest = createCommitSuggest({
      cli: fakeGitCli({ stagedDiff: gitOutput('   \n') }),
      files: repoFiles,
      print,
      platform: 'posix',
      promptText: catalogueTexts('en')
    })
    expect(await suggest.start(absolutePath('/repo')).done).toEqual({ ok: false, reason: 'nothing-staged' })
    expect(print).not.toHaveBeenCalled()
  })

  it('bricht den laufenden claude-Prozess über AbortSignal ab und meldet cancelled', async () => {
    let seenSignal: AbortSignal | undefined
    const suggest = createCommitSuggest({
      cli: fakeGitCli({ stagedDiff: gitOutput(SAMPLE_DIFF) }),
      files: repoFiles,
      print: (_args, options) =>
        new Promise<AgentCliResult>((resolve) => {
          seenSignal = options.signal
          options.signal.addEventListener('abort', () => resolve({ reason: 'canceled' }), { once: true })
        }),
      platform: 'posix',
      promptText: catalogueTexts('en')
    })

    const { id, done: running } = suggest.start(absolutePath('/repo'))
    await new Promise((resolve) => setTimeout(resolve, 0))
    suggest.cancel(absolutePath('/anders'), id)
    suggest.cancel(absolutePath('/repo'), 'fremd')
    expect(seenSignal?.aborted).toBe(false)

    suggest.cancel(absolutePath('/repo'), id)
    expect(seenSignal?.aborted).toBe(true)
    expect(await running).toEqual({ ok: false, reason: 'cancelled' })
  })

  it('meldet busy bei parallelem Aufruf im selben Ordner', async () => {
    let finish!: (result: AgentCliResult) => void
    const suggest = createCommitSuggest({
      cli: fakeGitCli({ stagedDiff: gitOutput(SAMPLE_DIFF) }),
      files: repoFiles,
      print: (_args, _options, stdout) =>
        new Promise<AgentCliResult>((resolve) => {
          finish = (res) => {
            stdout('Nachricht')
            resolve(res)
          }
        }),
      platform: 'posix',
      promptText: catalogueTexts('en')
    })

    const first = suggest.start(absolutePath('/repo')).done
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(await suggest.start(absolutePath('/repo')).done).toEqual({ ok: false, reason: 'busy' })

    finish({ exitCode: 0, stderr: '' })
    expect(await first).toEqual({ ok: true, message: 'Nachricht' })
  })

  it('übersetzt Timeout, leere Ausgabe und Fehler in geschlossene Gründe', async () => {
    const timedOut = createCommitSuggest({
      cli: fakeGitCli({ stagedDiff: gitOutput(SAMPLE_DIFF) }),
      files: repoFiles,
      print: async () => ({ reason: 'timeout' }),
      platform: 'posix',
      promptText: catalogueTexts('en')
    })
    expect(await timedOut.start(absolutePath('/repo')).done).toEqual({ ok: false, reason: 'timeout' })

    const empty = createCommitSuggest({
      cli: fakeGitCli({ stagedDiff: gitOutput(SAMPLE_DIFF) }),
      files: repoFiles,
      print: async (_args, _options, stdout) => {
        stdout('   \n')
        return { exitCode: 0, stderr: '' }
      },
      platform: 'posix',
      promptText: catalogueTexts('en')
    })
    expect(await empty.start(absolutePath('/repo')).done).toEqual({ ok: false, reason: 'empty' })

    const failed = createCommitSuggest({
      cli: fakeGitCli({ stagedDiff: gitOutput(SAMPLE_DIFF) }),
      files: repoFiles,
      print: async () => ({ exitCode: 1, stderr: 'auth error' }),
      platform: 'posix',
      promptText: catalogueTexts('en')
    })
    expect(await failed.start(absolutePath('/repo')).done).toEqual({ ok: false, reason: 'failed' })
  })

  it('das Ende der Umgebung und dispose brechen laufende Vorschläge ab und geben busy frei (git/10)', async () => {
    const signals: AbortSignal[] = []
    const suggest = createCommitSuggest({
      cli: fakeGitCli({ stagedDiff: gitOutput(SAMPLE_DIFF) }),
      files: repoFiles,
      print: (_args, options) =>
        new Promise<AgentCliResult>((resolve) => {
          signals.push(options.signal)
          options.signal.addEventListener('abort', () => resolve({ reason: 'canceled' }), { once: true })
        }),
      platform: 'posix',
      promptText: catalogueTexts('en')
    })

    const first = suggest.start(absolutePath('/repo')).done
    await new Promise((resolve) => setTimeout(resolve, 0))
    suggest.environmentClosed(absolutePath('/anders'))
    expect(signals[0]?.aborted).toBe(false)
    suggest.environmentClosed(absolutePath('/repo'))
    expect(await first).toEqual({ ok: false, reason: 'cancelled' })

    const second = suggest.start(absolutePath('/repo')).done
    await new Promise((resolve) => setTimeout(resolve, 0))
    suggest.dispose()
    expect(await second).toEqual({ ok: false, reason: 'cancelled' })
  })
})
