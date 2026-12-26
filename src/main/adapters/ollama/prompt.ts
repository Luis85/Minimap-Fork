/**
 * Der Systemprompt der eigenen Schleife (G17): ein kurzer eingebauter Teil (Werkzeuge, Arbeitsordner, Sprache) und
 * `AGENTS.md` des Arbeitsordners, falls vorhanden; nie `CLAUDE.md`. Der Wortlaut steht im Katalog der Prompts
 * (`ollama.*`, cli-aufrufe/21) in der Sprache der App; zusammengesetzt und gekürzt vom Kodierer `ollama`. Er wird je
 * Lauf neu gebaut; der letzte liegt mit im Kontext (`ollama/<threadId>.json`, G36), damit die Session-Details ihn nach
 * einem Neustart zeigen.
 */
import { entryPath, type AbsolutePath } from '../../../shared/brands'
import { ollamaSystem, type OllamaSystem } from '../../../shared/prompts/encode/ollama'
import type { PromptTextOf } from '../../../shared/prompts/text-of'
import { agentView } from '../../ports/data-folder'
import type { EnvironmentFiles } from '../../ports/environment-files'

type PromptFiles = Pick<EnvironmentFiles, 'readText' | 'dataFolder' | 'guarded'>

/** `AGENTS.md` im Arbeitsordner; fehlt sie, ist sie unlesbar oder liegt sie in Minimaps Datenordner, nichts. */
async function agentsFile(files: PromptFiles, cwd: AbsolutePath): Promise<string | undefined> {
  const read = await agentView(files)
    .readText(cwd, entryPath('AGENTS.md'), { maxBytes: 1_000_000 })
    .catch(() => undefined)
  return read && !('reason' in read) ? read.text : undefined
}

export async function systemPrompt(
  files: PromptFiles,
  input: Omit<OllamaSystem, 'cwd' | 'agents'> & { cwd: AbsolutePath },
  text: PromptTextOf
): Promise<string> {
  return ollamaSystem({ ...input, agents: await agentsFile(files, input.cwd) }, text)
}
