/**
 * Der Schritt jedes Starts, bevor der Prompt an die CLI geht (cli-aufrufe/36):
 * setzt Worktree, Branch, Basis, Projekt, Umgebung, Datum, Sprache, Anbieter
 * und Modell ein (`fillStartPlaceholders`). Außerhalb eines Worktrees liest er
 * Branch und Basis über den Git-Port im Startordner, nur wenn der Text sie nennt.
 */
import { DEFAULT_PROVIDER_ID } from '../../shared/agent-provider'
import { worktreeNameOf } from '../../shared/git/branches'
import type { AgentWorktree } from '../../shared/git/worktree-agent'
import { processLanguage } from '../../shared/i18n/current'
import { fillStartPlaceholders, startNeedsGit } from '../../shared/template-variables/start'
import type { TemplateContext } from '../../shared/template-variables/types'
import { readBranchAndBase, type BranchReads } from '../git/branch-and-base'
import type { StartInput } from '../ports/claude-cli'

interface StartPlace {
  environmentPath: string
  cwd: string
  worktree: AgentWorktree | undefined
}

/** Das Datum des Rechners, ISO (`2026-12-21`), in seiner Zeitzone. */
const isoDay = (now: Date): string =>
  [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('-')

/** Ein wörtlicher Prompt (Übergabe an ein Terminal) und ein Start ohne Prompt bleiben, wie sie sind. */
export async function fillStartInput(
  dependencies: { gitCli?: BranchReads | undefined; literalPrompt?: boolean | undefined },
  input: StartInput,
  place: StartPlace,
  now = new Date()
): Promise<StartInput> {
  if (input.prompt === undefined || dependencies.literalPrompt) return input
  const { environmentPath, cwd, worktree } = place
  const git =
    !worktree && dependencies.gitCli && startNeedsGit(input.prompt)
      ? await readBranchAndBase(dependencies.gitCli, cwd).catch(() => undefined)
      : undefined
  const context: TemplateContext = {
    worktree,
    git,
    environment: { name: worktreeNameOf(environmentPath) ?? environmentPath, path: environmentPath },
    date: isoDay(now),
    language: processLanguage(),
    provider: input.providerId ?? DEFAULT_PROVIDER_ID,
    model: input.model
  }
  return { ...input, prompt: fillStartPlaceholders(input.prompt, context) }
}
