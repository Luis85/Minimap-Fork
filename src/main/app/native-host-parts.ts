/**
 * Die Teile der nativen Sessions auf dem echten System (`AppParts['native']`): Fernsteuerung, Bestandsaufnahme,
 * Repository und Gedächtnis des Ordners (native-agent-sessions/57), Erweiterungen, Index, Besitz der Checkouts und
 * die Anbieter Codex und Claude. Der Zusammenbau (`host-parts.ts`) reicht Plattform und GitHub herein.
 */
import { remoteHost } from './remote-host'
import { nativeClaudeProvider } from '../adapters/claude-native'
import { nativeInventory } from '../adapters/node-files/native-inventory'
import { nativeFolderFactsReader } from '../adapters/node-files/native-folder-facts'
import { nativeExtensions } from '../adapters/extensions'
import { codexProvider } from '../adapters/electron/codex-provider'
import { checkoutOwners } from '../adapters/checkout-owners'
import { electronShell } from '../adapters/electron/shell'
import { nativeIndex } from '../adapters/git-cli/native-index'
import { nodeGitFiles } from '../adapters/node-files/git-files'
import { environmentFiles } from '../adapters/node-files/text-files'
import { noEndpointVariables, withAgentEnvironment } from '../mcp-endpoint'
import type { HostPlatform } from '../ports/host-platform'
import type { GitHubClient } from '../ports/github-client'
import type { AppParts } from './app-parts'

export function nativeHostParts(platform: HostPlatform, github: GitHubClient): AppParts['native'] {
  return {
    remote: remoteHost,
    inventory: nativeInventory(platform, environmentFiles),
    folderFacts: nativeFolderFactsReader(platform, electronShell),
    extensions: nativeExtensions(platform, environmentFiles),
    index: nativeIndex(platform, github),
    owners: (appFiles) => checkoutOwners(appFiles.file('checkout-writers'), nodeGitFiles),
    codex: (appFiles, owners, environment) =>
      codexProvider(platform.id, appFiles.file('codex'), appFiles.info().version, owners, environment),
    claude: (owners, environment = noEndpointVariables, interactions) =>
      nativeClaudeProvider(
        withAgentEnvironment(platform, environment),
        undefined,
        environmentFiles,
        owners,
        interactions
      )
  }
}
