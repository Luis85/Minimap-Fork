import type { NativeCapabilities, NativeStart } from '../../../shared/sessions/native-provider'
import { imageFile, maxContextBytes } from '../../../shared/sessions/native-context'
import { isolated } from './access'

export function capabilities(): NativeCapabilities {
  return {
    version: 'claude-cli-print-v1',
    models: ['sonnet', 'opus'].map((id) => ({ id, efforts: [], defaultEffort: null, images: false })),
    profiles: ['read-only'],
    features: {
      stream: 'confirmed',
      'no-tools': 'confirmed',
      history: 'confirmed',
      resume: 'confirmed',
      interrupt: 'confirmed',
      references: 'confirmed',
      attachments: 'confirmed',
      skills: 'unsupported',
      'workspace-write': 'unsupported',
      'file-approval': 'unsupported',
      'command-approval': 'unsupported'
    }
  }
}

export function printArgs({ sessionId, config }: NativeStart, resume: boolean) {
  return [
    ...isolated,
    '-p',
    '--verbose',
    '--output-format',
    'stream-json',
    '--include-partial-messages',
    '--tools',
    '',
    '--disable-slash-commands',
    '--permission-prompts',
    'none',
    '--permission-mode',
    'dontAsk',
    '--strict-mcp-config',
    '--mcp-config',
    JSON.stringify({ mcpServers: {} }),
    '--no-chrome',
    '--settings',
    JSON.stringify({ disableAllHooks: true, autoMemoryEnabled: false, permissions: { deny: ['*'] } }),
    '--model',
    config.model,
    resume ? '--resume' : '--session-id',
    sessionId
  ]
}

function referenceText(ref: NativeStart['references'][number], content: string | undefined) {
  if (ref.kind === 'skill') return
  if (ref.kind === 'attachment' && imageFile.test(ref.name)) return
  if (ref.kind === 'quote' || ref.kind === 'review-line') return ref
  if (content === undefined) return
  return { ...ref, text: content }
}

/** Nur der vom Hauptprozess geprüfte Inhalt geht an stdin. Kein Pfad wird hier erneut geöffnet. */
export function promptText({ prompt, config, references, contents }: NativeStart) {
  if (config.profile !== 'read-only' || config.effort !== null) return
  if (!capabilities().models.some((item) => item.id === config.model)) return
  if (!references.length) return prompt
  const texts = new Map(contents?.map((item) => [item.index, item.text]))
  const context = []
  let size = 0
  for (const [index, ref] of references.entries()) {
    const value = referenceText(ref, texts.get(index))
    if (!value) return
    size += Buffer.byteLength(value.text)
    if (size > maxContextBytes) return
    context.push(value)
  }
  return JSON.stringify({ prompt, context })
}
