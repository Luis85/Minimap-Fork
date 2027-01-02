/** Der echte Feedback-Zugang setzt das gestartete App-Paket und ein mögliches Fenster voraus (release/08). */
import { electronAppShell } from '../adapters/electron/app-shell'
import { isPackagedFeedbackApp } from '../adapters/electron/feedback-package'
import { createGitHubClient, createGitHubWithFeedback } from '../adapters/github-cli'
import { platform as systemPlatform } from '../adapters/platform'
import type { StartKind } from '../ports/app-shell'
import type { GitHubClient } from '../ports/github-client'
import type { HostPlatform } from '../ports/host-platform'

export function githubOn(host: HostPlatform, start?: StartKind): GitHubClient {
  if (host !== systemPlatform) return createGitHubClient(async () => undefined)
  if (start !== 'app' && start !== 'serve') return createGitHubClient()
  if (!electronAppShell.canShowWindows() || !isPackagedFeedbackApp(host.id)) return createGitHubClient()
  return createGitHubWithFeedback()
}
