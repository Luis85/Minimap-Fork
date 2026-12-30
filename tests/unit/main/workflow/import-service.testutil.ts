/** Der Dienst „Anforderungen importieren“ mit einer Quelle im Speicher, für seine Tests (workflow-board/76, 84). */
import { vi } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import type { ServiceCaller } from '@src/main/ports/environment-services'
import type { MarkdownSource } from '@src/main/ports/markdown-source'
import type { RequirementsImport } from '@src/main/ports/requirements-import'
import type { AbsolutePath, ConnectionId } from '@src/shared/brands'
import type { ImportMapping } from '@src/shared/workflow/import/mapping'
import { memoryImportPlanner } from '@tests/fakes/import-planner'
import { memoryMarkdownSource } from '@tests/fakes/markdown-source'
import { importParts, servicesWithImport } from '@tests/fakes/requirements-import'
import { environment } from './workflow.testutil'

export const OWNER: ServiceCaller = { kind: 'owner' }
export const feature = (title: string) => `---\ntype: Feature\ntitle: ${title}\n---\n`
export const windowNamed = (id: string) => ({ kind: 'owner', window: id as ConnectionId }) as const
/** Wer welche Quelle öffnet: Zwei Fenster sind zwei Halter. */
export const A = { caller: windowNamed('fenster-a'), source: '/a' }
export const B = { caller: windowNamed('fenster-b'), source: '/a' }

export function setup(
  wrap: (source: MarkdownSource) => MarkdownSource = (source) => source,
  more: Record<string, string> = {}
) {
  const tree: Record<string, string> = {
    ...{ '/a/Suche.md': feature('Suche'), '/b/Ausleihe.md': feature('Ausleihe') },
    ...more
  }
  const links: Record<string, string | null> = {}
  const source = memoryMarkdownSource(tree, links)
  const planner = memoryImportPlanner()
  const log = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }
  const parts = importParts(environmentFiles, { markdownSource: wrap(source), importPlanner: planner, log })
  let open: AbsolutePath[] = [environment]
  const services = servicesWithImport(parts, () => open)
  const as = async <R>(caller: ServiceCaller, run: (imports: RequirementsImport) => Promise<R>) => {
    const answer = await services.use('requirementsImport', { caller, environment }, run)
    return answer as Exclude<typeof answer, { reason: 'environment-not-open' | 'extension-off' }>
  }
  const opened = async ({ caller, source: from }: typeof A) => {
    const answer = await as(caller, (imports) => imports.open(from))
    if ('reason' in answer) throw new Error(answer.reason)
    return answer.mapping
  }
  const run = ({ caller, source: from }: typeof A, mapping: ImportMapping) =>
    as(caller, (imports) => imports.run(from, mapping))
  const show = (paths: AbsolutePath[]) => {
    open = paths
    services.environmentClosed()
  }
  return { tree, links, source, planner, parts, log, services, as, opened, run, show }
}

export const others = [
  { kind: 'external', client: 'skript' },
  { kind: 'minimap-agent', agentId: 'pruefer' },
  { kind: 'plugin', id: 'uhr' }
] as unknown as readonly ServiceCaller[]
