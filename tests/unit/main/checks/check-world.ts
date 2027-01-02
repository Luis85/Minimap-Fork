/** Echte Checks aus Dateien im Speicher hinter dem echten Tor (checks/11, 14). */
import type { RecognizedCaller } from '@src/main/agent-api'
import { checkSources, readProjectChecks } from '@src/main/checks'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import type { EnvironmentServices } from '@src/main/ports/environment-services'
import type { grantRequestSchema } from '@src/shared/workflows/grant-requests'
import { absolutePath, entryPath } from '@src/shared/brands'
import type { InferOutput } from 'valibot'
import { fakeWorkflowCipher } from '@tests/fakes/workflow-cipher'
import { codex, ownAgent } from '@tests/support/agent-api-example'
import { gateOfBoard } from '@tests/support/window-operations'
import { root, runsWorld, service, workflow } from '../workflow/runs/runs-harness'

type Shown = InferOutput<typeof grantRequestSchema>
export const LINT = '.minimap/checks/lint.yaml'
export const SCRIPT = 'pruefen/lint.mjs'
export const agent = { ...ownAgent, environment: root } as RecognizedCaller
export const client = { ...codex, environment: root } as RecognizedCaller

/** Der Worktree eines Agenten; mit eigenen Dateien, weil der Ersatz im Speicher nur einen Ordner kennt. */
export const TREE = absolutePath('/worktree-fix')

/** `pull`: der Pull Request, dessen Branch im Worktree liegt; seine eigenen Checks zählen dort mit (checks/23). */
export async function world(tree?: EnvironmentFiles, pull?: string) {
  const ofTree = (folder: string) => ({ pull: folder === TREE ? pull : undefined })
  const at = (files: EnvironmentFiles, folder: string) => (folder === TREE && tree) || files
  const all = await runsWorld(
    workflow([service('eins')]),
    {
      [LINT]: 'title: Lint\nrun: pruefen/lint.mjs\n',
      [SCRIPT]: 'console.log(1)\n',
      '.minimap/checks/alles.yaml': 'checks: [lint]\n'
    },
    () => ({
      workflowCipher: fakeWorkflowCipher(),
      worktrees: { rootsOf: () => (tree ? [TREE] : []) } as never,
      contributions: {
        workflowDecisions: () => undefined,
        pullRequestFacts: () => undefined,
        pullRequestClaims: () => undefined,
        workflowDefinitions: () => [
          async (files, environment) => {
            const read = await readProjectChecks(at(files, environment), environment, ofTree(environment))
            return 'reason' in read ? [] : read.checks.map(({ definition }) => definition)
          }
        ],
        workflowSources: (files, environment, version) =>
          checkSources(at(files, environment), environment, version, ofTree(environment).pull)
      }
    })
  )
  const gate = gateOfBoard(all.app.services as unknown as EnvironmentServices)
  const plain = (answer: object) => ('value' in answer ? (answer.value as Record<string, unknown>) : { ...answer })
  const ask = async (operation: string, input: object = {}, caller = agent) =>
    plain(await gate.answer({ operation, caller, input }))
  const human = async (operation: string, input: object = {}) =>
    plain(await gate.forWindow.answer({ operation, caller: { kind: 'owner', environment: root }, input }))
  async function versionOf(name: string) {
    const read = await readProjectChecks(all.files, root)
    if ('reason' in read) throw new Error(read.reason)
    const { id, version } = read.checks.find(({ check }) => check.name === name)!.definition
    return { id, version, file: `${id}@${version}.published.bpmn` }
  }
  const request = async (name = 'lint', caller = agent, reason = 'Ich prüfe meinen Fix.') =>
    ask('workflows.request-grant', { ...(await versionOf(name)), reason }, caller)
  const open = async () => (await human('workflows.pending-grant-requests'))['requests'] as Shown[]
  const states = async (caller = agent) =>
    ((await ask('workflows.list-grant-requests', {}, caller))['requests'] as { state: string }[]).map(
      ({ state }) => state
    )
  const decide = async (decision: 'grant' | 'decline', shown?: Shown) => {
    const { id, seen } = shown ?? (await open())[0]!
    return human('workflows.decide-grant-request', { request: id, seen, decision })
  }
  const write = (path: string, text: string) => all.files.writeText(root, entryPath(path), text, 'any')
  const granted = async (name = 'lint') => (await ask('workflows.effect-plan', await versionOf(name)))['granted']
  return { ...all, gate, ask, human, versionOf, request, open, states, decide, write, granted }
}
