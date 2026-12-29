/**
 * Speichert die Workflow-Konfiguration einer Umgebung (workflow-board/41): in
 * `.minimap/workflow.json`, wenn es die Datei gibt, sonst lokal, und immer nur über den
 * Stand, den der Aufrufer gelesen hat (`revisedConfig`). Danach erfährt jeder, der der Konfiguration
 * folgt, den neuen Stand. Genutzt vom Dienst `boardSettings` (workflow-board/81) und vom
 * Import neuer Epics (workflow-board/60); beide warten in derselben Warteschlange.
 */
import type { AbsolutePath } from '../../shared/brands'
import { Failed } from '../../shared/failure'
import type { FileProblem } from '../../shared/file-problem'
import { processLanguage } from '../../shared/i18n/current'
import { adoptsConfigPrompts } from '../../shared/workflow/builtin-templates'
import { REPO_CONFIG_PATH, type WorkflowConfig } from '../../shared/workflow/model'
import { mergeTemplates } from '../../shared/workflow/templates'
import type { EnvironmentFiles } from '../ports/environment-files'
import { saveWorkflowConfig } from './config-store'
import { queueKey, type Board, type BoardState } from './board'
import {
  entryRevision,
  localTemplates,
  revisedConfig,
  revisedConfigWithEntry,
  type ConfigParts,
  type RevisedConfig
} from './follow'
import { writeRepoConfig } from './repo-config'
import { readTemplateLists } from './templates'

type SaveConfigParts = ConfigParts &
  Parameters<typeof localTemplates>[0] & {
    board: { state: Pick<BoardState, 'serially'>; watch: Pick<Board['watch'], 'configChanged'> }
    /**
     * Woraus die Vorlagen kommen, die über die Prompts entscheiden; ohne `files`. Minimap fragt sie für sich: Sonst
     * schriebe ein Aufrufer, der die lokalen Vorlagen nicht sieht, eine andere Datei als das Fenster.
     */
    templateFiles?: EnvironmentFiles | undefined
  }

/** Die Konfiguration steht nur im Profil, und das ließ sich nicht lesen oder schreiben. */
type NotSaved = { kind: 'unsaved' }

/**
 * `saved` mit dem Stand danach; `changed`: Die Konfiguration ist seit `revision` eine andere und bleibt, wie sie ist (der
 * neue Stand ist schon an die Fenster gegangen); `failed` mit Grund.
 */
type SaveConfigOutcome =
  | { kind: 'saved'; state: RevisedConfig }
  | { kind: 'changed'; state: RevisedConfig }
  | NotSaved
  | ({ kind: 'failed' } & FileProblem)

/** `exists`: Es gibt `.minimap/workflow.json` schon; `refused`: Der Weg dorthin führt hinaus. */
type StoreConfigOutcome =
  | { kind: 'saved'; state: RevisedConfig }
  | { kind: 'exists' | 'refused' }
  | NotSaved
  | ({ kind: 'failed' } & FileProblem)

/**
 * Lesen, Vergleichen und Schreiben der Konfiguration einer Umgebung nacheinander. Gegen einen anderen Prozess prüft das
 * Schreiben den Stand noch einmal selbst, in der Datei wie im Profil.
 */
const alone = <Result>(parts: SaveConfigParts, environmentPath: AbsolutePath, run: () => Promise<Result>) =>
  parts.board.state.serially(queueKey(environmentPath, REPO_CONFIG_PATH), run)

/** Führt einen Zugriff aufs Profil aus; wirft der Speicher, ist nichts gespeichert. */
function inProfile<Value>(use: () => Value): { value: Value } | NotSaved {
  try {
    return { value: use() }
  } catch (error) {
    if (error instanceof Failed) return { kind: 'unsaved' }
    throw error
  }
}

/**
 * Kommen `prompt`, `featurePrompt` und `boardPrompt` noch in
 * `.minimap/workflow.json`? Nur solange sie Quelle sind: keine Datei-Vorlage
 * (Repo oder lokal) bietet einen Einstieg der Vorgaben an, die sie übernehmen
 * (`adoptsConfigPrompts`, session-templates/04, always-on-agents/05).
 */
async function keepsConfigPrompts(parts: SaveConfigParts, environmentPath: AbsolutePath): Promise<boolean> {
  const lists = await readTemplateLists(parts.templateFiles ?? parts.files, environmentPath, localTemplates(parts))
  return adoptsConfigPrompts(mergeTemplates(lists.repo, lists.local))
}

/** Speichert `wanted`, wenn die Konfiguration noch den Stand `revision` hat. */
export const saveConfigState = (
  parts: SaveConfigParts,
  environmentPath: AbsolutePath,
  wanted: WorkflowConfig,
  revision: string
): Promise<SaveConfigOutcome> =>
  alone(parts, environmentPath, async () => {
    const before = await revisedConfig(parts, environmentPath)
    if (before.revision !== revision) {
      parts.board.watch.configChanged(environmentPath)
      return { kind: 'changed', state: before }
    }
    if (before.source === 'repo') {
      const keeps = await keepsConfigPrompts(parts, environmentPath)
      const written = await writeRepoConfig(parts.files, environmentPath, wanted, before.hash ?? '', keeps)
      const after = await revisedConfig(parts, environmentPath)
      if (written.kind === 'failed') return written
      parts.board.watch.configChanged(environmentPath)
      return written.kind === 'saved' ? { kind: 'saved', state: after } : { kind: 'changed', state: after }
    }
    const holds = (entry: unknown) => entryRevision(parts.files, entry) === revision
    const saved = inProfile(() =>
      saveWorkflowConfig(parts.boardConfig, environmentPath, wanted, processLanguage(), holds)
    )
    if ('kind' in saved) return saved
    const after = await revisedConfig(parts, environmentPath)
    // Alle Fenster dieser Umgebung lesen vom neuen Ordner.
    parts.board.watch.configChanged(environmentPath)
    return { kind: 'reason' in saved.value ? 'changed' : 'saved', state: after }
  })

/**
 * „Im Repository speichern“: legt `.minimap/workflow.json` aus der lokalen Konfiguration an. Eine vorhandene bleibt.
 * `mayName`: Darf der Aufrufer die eingestellten Ordner kennen? Sonst nennte sie die Datei.
 */
export const storeConfigState = (
  parts: SaveConfigParts,
  environmentPath: AbsolutePath,
  mayName: (folder: string) => Promise<boolean>
): Promise<StoreConfigOutcome> =>
  alone(parts, environmentPath, async () => {
    // Konfiguration und mitgenommene Schlüssel aus einem Lesen: Sonst passten sie nicht zusammen, wenn jemand dazwischen speichert.
    const { state: before, entry, unread } = await revisedConfigWithEntry(parts, environmentPath)
    if (before.source === 'repo') return { kind: 'exists' }
    const { root, worktreeLocation } = before.config
    if (!(await mayName(root)) || !(await mayName(worktreeLocation))) return { kind: 'refused' }
    if (unread) return { kind: 'unsaved' }
    const keeps = await keepsConfigPrompts(parts, environmentPath)
    const written = await writeRepoConfig(
      ...([parts.files, environmentPath, before.config, null, keeps, entry] as const)
    )
    if (written.kind === 'refused' || written.kind === 'failed') return written
    const after = await revisedConfig(parts, environmentPath)
    parts.board.watch.configChanged(environmentPath)
    return written.kind === 'saved' ? { kind: 'saved', state: after } : { kind: 'exists' }
  })
