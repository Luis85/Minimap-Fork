/**
 * Was ein Fenster am Board einrichtet (workflow-board/81): je Anfrage eine Operation aus `set-up-the-board.ts` am Tor, mit
 * der Antwortform, die die Oberfläche kennt. Vorlagen im Profil haben ihre eigenen Operationen, die nur der Mensch ruft.
 *
 * Die Operationen nennen nach dem Schreiben nur Ort und Stand. Die ganze Konfiguration liest das Fenster danach aus
 * `board.watch-config`, dem Strom, aus dem es sie zeigt; eine Vorlage ergibt sich aus dem, was es schickte.
 */
import type * as v from 'valibot'
import { boardCheckRoot } from '../../../shared/agent-api/operations/look-something-up-on-the-board'
import * as setUp from '../../../shared/agent-api/operations/set-up-the-board'
import { boardWatchConfig } from '../../../shared/agent-api/operations/watch-the-board'
import type { RefusalDetail } from '../../../shared/agent-api/refusal-detail'
import type { workflow } from '../../../shared/contract/workflow'
import { Failed } from '../../../shared/failure'
import { fileProblem } from '../../../shared/file-problem'
import type { OutputOf } from '../../../shared/contract/define'
import {
  parseTemplate,
  serializeTemplate,
  type TemplateDeleteResult,
  type TemplateWriteResult
} from '../../../shared/workflow/templates'
import type { WindowConnection } from '../../ports/connection'
import { windowSnapshot, type AgentOperationParts } from './agent-operations'
import { askExplained, askOperation } from './gate-answers'

type Requests = Pick<
  typeof workflow,
  'saveConfig' | 'storeConfigInRepo' | 'saveTemplate' | 'deleteTemplate' | 'seedTemplates'
>
type Input<Name extends keyof Requests> = v.InferOutput<Requests[Name]['input']>
type Answer<Name extends keyof Requests> = Promise<OutputOf<Requests[Name]>>

/** Eine Datei, die nicht ging. Ohne sie ließ sich das Profil nicht schreiben; das lehnt die Anfrage ab wie bisher. */
function failed(detail: RefusalDetail | undefined) {
  if (!detail?.file) throw new Failed('unexpected', 'write-failed')
  return { kind: 'failed' as const, ...fileProblem(detail.file.reason, detail.file.entry) }
}

export function boardSettingsRoutes(operations: AgentOperationParts) {
  const setHistory = askOperation(operations, setUp.boardSetReviewHistory)
  const save = askExplained(operations, setUp.boardSaveConfig)
  const store = askExplained(operations, setUp.boardStoreConfigInRepo)
  const checkRoot = askOperation(operations, boardCheckRoot)
  const templates = {
    repo: {
      save: askExplained(operations, setUp.boardSaveTemplate),
      remove: askExplained(operations, setUp.boardDeleteTemplate),
      seed: askOperation(operations, setUp.boardSeedTemplates)
    },
    local: {
      save: askExplained(operations, setUp.boardSaveLocalTemplate),
      remove: askExplained(operations, setUp.boardDeleteLocalTemplate),
      seed: askOperation(operations, setUp.boardSeedLocalTemplates)
    }
  }
  const configNow = windowSnapshot(operations, boardWatchConfig)
  async function stateNow(sender: WindowConnection) {
    const state = await configNow({}, sender)
    if (!state) throw new Failed('unexpected', 'environment-not-open')
    return state
  }

  return {
    setReviewHistory: (enabled: boolean, sender: WindowConnection) => setHistory({ enabled }, sender),
    async saveConfig({ config, hash }: Input<'saveConfig'>, sender: WindowConnection): Answer<'saveConfig'> {
      const answer = await save({ config, revision: hash ?? '' }, sender)
      if ('value' in answer) return { kind: 'saved', state: await stateNow(sender) }
      const { reason, detail } = answer
      if (reason === 'revision-changed') return { kind: 'changed', state: await stateNow(sender) }
      if (reason === 'outside-scope') return { kind: 'invalid', problem: 'outside' }
      if (reason === 'write-failed') return failed(detail)
      // Die Operation sagt nur, dass der Ordner nicht taugt; woran es liegt, weiß dieselbe Frage wie beim Tippen.
      const { problem } = await checkRoot({ root: config.root }, sender)
      return { kind: 'invalid', problem: problem ?? 'invalid' }
    },
    async storeConfigInRepo(_input: undefined, sender: WindowConnection): Answer<'storeConfigInRepo'> {
      const answer = await store({}, sender)
      if ('value' in answer) return { kind: 'saved', state: await stateNow(sender) }
      if (answer.reason === 'config-exists') return { kind: 'exists', state: await stateNow(sender) }
      return answer.reason === 'outside-scope' ? { kind: 'refused' } : failed(answer.detail)
    },
    async saveTemplate(
      { origin, id, template, hash }: Input<'saveTemplate'>,
      sender: WindowConnection
    ): Promise<TemplateWriteResult> {
      const answer = await templates[origin].save({ id, template, revision: hash ?? undefined }, sender)
      if ('value' in answer) {
        const written = parseTemplate(id, origin, serializeTemplate(template))!
        return { kind: 'saved', template: { ...written, hash: answer.value.revision } }
      }
      switch (answer.reason) {
        case 'revision-changed':
          return { kind: 'changed' }
        case 'name-taken':
          return { kind: 'exists' }
        case 'outside-scope':
          return { kind: 'refused' }
        case 'write-failed':
          return failed(answer.detail)
      }
    },
    async deleteTemplate(
      { origin, id, hash }: Input<'deleteTemplate'>,
      sender: WindowConnection
    ): Promise<TemplateDeleteResult> {
      const answer = await templates[origin].remove({ id, revision: hash }, sender)
      if ('value' in answer) return { kind: 'deleted' }
      switch (answer.reason) {
        case 'not-found':
          return { kind: 'missing' }
        case 'revision-changed':
          return { kind: 'changed' }
        case 'outside-scope':
          return { kind: 'refused' }
        case 'write-failed':
          return failed(answer.detail)
      }
    },
    seedTemplates: async ({ origin }: Input<'seedTemplates'>, sender: WindowConnection) =>
      (await templates[origin].seed({}, sender)).entries
  }
}
