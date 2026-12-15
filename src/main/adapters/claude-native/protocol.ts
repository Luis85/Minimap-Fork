import { blockedRuntime, type RuntimeReport } from '../../../shared/sessions/native-runtime'
import { isolated, type Print } from './access'

const required = [
  '--print',
  '--safe-mode',
  '--restricted',
  '--setting-sources',
  '--settings',
  '--strict-mcp-config',
  '--mcp-config',
  '--disable-slash-commands',
  '--tools',
  '--disallowedTools',
  '--no-chrome',
  '--permission-mode',
  '--permission-prompt-tool',
  '--include-partial-messages',
  '--input-format',
  '--output-format',
  '--verbose',
  '--model',
  '--effort',
  '--resume',
  '--session-id'
]
const qualified = '2.1.346'

function qualifiedFlags(help: string) {
  const flags = new Set(help.match(/--[A-Za-z][A-Za-z-]*/g))
  return required.every((name) => flags.has(name)) && help.includes('stream-json')
}

async function probe(print: Print, signal: AbortSignal, flag: '--version' | '--help') {
  let data = ''
  const result = await print([...isolated, flag], { deadline: Date.now() + 10000, stdin: '', signal }, (part) => {
    if (data.length <= 131072) data += part.slice(0, 131073)
  })
  if ('reason' in result) return result
  if (result.exitCode !== 0 || data.length > 131072) return { reason: 'incompatible' } as const
  return { value: data }
}

// Der lokale Test liest die Optionen; die tatsächliche Werkzeugliste wird zusätzlich bei jedem init geprüft.
export async function inspectClaude(
  print: Print | undefined,
  available: () => Promise<boolean>,
  signal: AbortSignal,
  sealed = false
): Promise<RuntimeReport> {
  if (!print) return blockedRuntime('not-installed')
  try {
    if (signal.aborted || !(await available())) return blockedRuntime('permission-required')
    const result = await probe(print, signal, '--version')
    if ('reason' in result) return blockedRuntime(result.reason)
    const version = /^(\d{1,5}\.\d{1,5}\.\d{1,5}) \(Claude Code\)$/.exec(result.value.trim())?.[1]
    if (!version) return blockedRuntime('incompatible')
    const [major, minor, patch] = version.split('.').map(Number)
    if (major !== 2 || !minor || (minor === 1 && Number(patch) < 346)) return blockedRuntime('incompatible', version)
    const help = await probe(print, signal, '--help')
    if ('reason' in help) return blockedRuntime(help.reason, version)
    if (
      sealed &&
      (version !== qualified || !help.value.match(/--[A-Za-z][A-Za-z-]*/g)?.includes('--no-session-persistence'))
    )
      return blockedRuntime('incompatible', version)
    if (!qualifiedFlags(help.value)) return blockedRuntime('incompatible', version)
    return { version, protocol: version === qualified ? 'approval' : 'read-only', reason: null }
  } catch {
    return blockedRuntime('unavailable')
  }
}
