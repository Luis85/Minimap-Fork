import type { NativeCapabilities, NativeStart } from '../../../shared/sessions/native-provider'
import { efforts } from '../../../shared/new-session'
import { imageNameOf, maxContextBytes } from '../../../shared/sessions/native-context'
import type { ClaudeModes } from './protocol'
import type { SessionServerCommand } from '../../../shared/agent-api/session-server'
import { claudePrintValues, claudeSafeModeOverrides } from '../../../shared/cli-calls/claude'
import { composeCall } from '../../../shared/cli-calls/compose'
import { isCliCallRefusal, type CallRequest } from '../../../shared/cli-calls/types'
import type { AgentCliOptions, CliCalls } from '../../ports/agent-cli'
import type { ClaudePrintResult } from '../../ports/claude-cli'

const models = ['default', 'sonnet', 'opus', 'haiku']

const none: ClaudeModes = { workspace: false, bypass: false }

export function capabilities(
  projectSkills: boolean,
  version: string,
  approval: boolean,
  modes: ClaudeModes = none
): NativeCapabilities {
  const workspace = approval && modes.workspace
  const bypass = approval && modes.bypass
  const profiles: NativeCapabilities['profiles'] = approval ? ['read-only', 'approval'] : ['read-only']
  if (workspace) profiles.push('workspace')
  if (bypass) profiles.push('bypass')
  return {
    version,
    models: models.map((id) => ({ id, efforts: [...efforts], defaultEffort: null, images: true })),
    profiles,
    features: {
      stream: 'confirmed',
      history: 'confirmed',
      resume: 'confirmed',
      interrupt: 'confirmed',
      references: 'confirmed',
      attachments: 'confirmed',
      skills: approval && projectSkills ? 'confirmed' : 'unsupported',
      'workspace-write': workspace ? 'confirmed' : 'unsupported',
      bypass: bypass ? 'confirmed' : 'unsupported',
      sandbox: 'confirmed',
      'file-approval': approval ? 'confirmed' : 'unconfirmed',
      'command-approval': approval ? 'confirmed' : 'unconfirmed',
      // Werkzeuge für Arbeitsstände bietet Minimap der CLI nicht an (Forschung 46): Textweg.
      'work-context-tools': 'unsupported',
      // compact_boundary wird erkannt (isoliert getestet), aber ohne autorisierten echten Nachweis;
      // einen Auftrag mit korreliertem Abschluss bietet Minimap der CLI nicht an (Forschung 46, Ticket 71).
      'compaction-observe': 'unconfirmed',
      'compaction-request': 'unsupported',
      'compaction-completion': 'unsupported'
    }
  }
}

/**
 * Weg und Werte eines Turns (`sealed`: die werkzeuglose Prüfung); die Argumente setzt der Startdienst aus dem
 * Aufrufkatalog zusammen (cli-aufrufe/02). `server`: der Server `minimap` der Agenten-API für diesen Turn
 * (agenten-zugriff/11). `safeMode`: die Einstellung `claudeSafeMode` setzt `--safe-mode`; er nimmt auch `minimap` aus
 * `--mcp-config`, darum gibt der Aufrufer dann keinen Server (agenten-zugriff/11).
 */
export function printCall(
  start: NativeStart,
  resume: boolean,
  sealed = false,
  server?: SessionServerCommand,
  safeMode = false,
  stdin = ''
): { path: string; request: CallRequest } {
  return {
    path: sealed ? 'claude.sealed-review' : 'claude.chat',
    request: {
      values: claudePrintValues(start, resume, sealed, server),
      input: { kind: 'stream-json', value: stdin },
      overrides: claudeSafeModeOverrides(safeMode)
    }
  }
}

/** Startet einen Turn über den Startdienst; ein Aufruf, der sich nicht zusammensetzen lässt, startet nicht. */
export async function startPrint(
  calls: Pick<CliCalls, 'start'>,
  { path, request }: ReturnType<typeof printCall>,
  options: AgentCliOptions,
  stdout: (text: string) => void
): Promise<ClaudePrintResult> {
  const result = await calls.start(path, request, options, stdout)
  return isCliCallRefusal(result) ? { reason: 'unsupported' } : result
}

/** Die Argumente, wie der Startdienst sie zusammensetzt; leer, wenn sich der Aufruf nicht zusammensetzen lässt. */
export function printArgs(
  start: NativeStart,
  resume: boolean,
  sealed = false,
  server?: SessionServerCommand,
  safeMode = false
): string[] {
  const { path, request } = printCall(start, resume, sealed, server, safeMode)
  const plan = composeCall(path, request.overrides ?? {}, request)
  return 'reason' in plan ? [] : [...plan.args]
}

function imageSource(name: string, text: string) {
  const ext = name.split('.').at(-1)?.toLowerCase()
  const mime = 'image/' + (ext === 'jpg' ? 'jpeg' : ext)
  const prefix = 'data:' + mime + ';base64,'
  if (!text.startsWith(prefix)) return
  const data = text.slice(prefix.length)
  if (data.length > 4 * Math.ceil(maxContextBytes / 3)) return
  const bytes = Buffer.from(data, 'base64')
  if (bytes.toString('base64') !== data || !matchesImage(mime, bytes)) return
  return { size: bytes.length, source: { type: 'base64', media_type: mime, data } }
}

function matchesImage(mime: string, bytes: Buffer) {
  if (mime === 'image/png') return bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
  if (mime === 'image/jpeg') return bytes.subarray(0, 3).toString('hex') === 'ffd8ff'
  return (
    mime === 'image/webp' && bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP'
  )
}

const profiles: readonly NativeStart['config']['profile'][] = ['read-only', 'approval', 'workspace', 'bypass']

function validOptions({ model, effort, profile, shell }: NativeStart['config']) {
  if (!profiles.includes(profile)) return false
  if (shell && profile !== 'approval') return false
  return models.includes(model) && (effort === null || efforts.some((option) => option === effort))
}

function contextBlock(
  ref: NativeStart['references'][number],
  payload: string | undefined,
  skills: ReadonlyMap<string, string>
) {
  if (ref.kind === 'skill') {
    const instructions = skills.get(ref.id)
    if (!instructions || payload !== undefined) return
    return { text: JSON.stringify({ ...ref, instructions }), bytes: Buffer.byteLength(instructions) }
  }
  const imageName = imageNameOf(ref)
  if (imageName !== undefined) {
    const image = payload && imageSource(imageName, payload)
    if (!image) return
    return { text: JSON.stringify(ref), bytes: 0, image }
  }
  const text = 'text' in ref ? ref.text : payload
  if (text === undefined || text.includes('\0')) return
  return { text: JSON.stringify({ ...ref, text }), bytes: Buffer.byteLength(text) }
}

/** Nur der vom Hauptprozess geprüfte Inhalt geht an stdin. Kein Pfad wird hier erneut geöffnet. */
export function promptText(
  { sessionId, prompt, config, references, contents = [] }: NativeStart,
  skills: ReadonlyMap<string, string> = new Map()
) {
  if (!validOptions(config)) return
  const texts = new Map(contents.map((item) => [item.index, item.text]))
  if (texts.size !== contents.length) return
  const content = []
  let size = 0
  for (const [index, ref] of references.entries()) {
    const block = contextBlock(ref, texts.get(index), skills)
    if (!block) return
    if (!('text' in ref)) texts.delete(index)
    size += block.bytes
    size += block.image?.size ?? 0
    if (size > maxContextBytes) return
    content.push({ type: 'text', text: block.text })
    if (block.image) content.push({ type: 'image', source: block.image.source })
  }
  if (texts.size) return
  content.push({ type: 'text', text: prompt })
  return (
    JSON.stringify({
      type: 'user',
      session_id: sessionId,
      parent_tool_use_id: null,
      message: { role: 'user', content }
    }) + '\n'
  )
}
