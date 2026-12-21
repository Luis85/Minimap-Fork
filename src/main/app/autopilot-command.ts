import * as v from 'valibot'
import {
  MAX_CONCURRENCY,
  fetchMinutesSchema,
  reviewLimitSchema,
  type AutopilotConfig
} from '../../shared/autopilot/config'
import { autopilotPermissionModes } from '../../shared/autopilot/unattended-start'
import { efforts, sessionModelSchema } from '../../shared/new-session'

const options = v.strictObject({
  concurrency: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_CONCURRENCY))),
  fetchMinutes: v.optional(fetchMinutesSchema),
  reviewLimit: v.optional(reviewLimitSchema),
  model: v.optional(sessionModelSchema),
  permissionMode: v.optional(v.picklist(autopilotPermissionModes)),
  effort: v.optional(v.picklist(efforts)),
  cleanupMerged: v.optional(v.boolean())
})
interface Command {
  folder: string
  json: boolean
  save: boolean
  check: boolean
  status: boolean
  overrides: v.InferOutput<typeof options>
}
const invalid = { reason: 'invalid' } as const
const decimal = (raw: string) => (/^\d+$/.test(raw) ? Number(raw) : NaN)

function assign(flags: Record<string, unknown>, name: string, value: string) {
  switch (name) {
    case '--concurrency':
      flags['concurrency'] = decimal(value)
      break
    case '--review-limit':
      flags['reviewLimit'] = decimal(value)
      break
    case '--fetch':
      flags['fetchMinutes'] = decimal(value.replace(/m$/, ''))
      break
    case '--model':
      flags['model'] = value
      break
    case '--effort':
      flags['effort'] = value
      break
    case '--permission-mode':
      flags['permissionMode'] = value
      break
    default:
      return false
  }
  return true
}

function collect(args: readonly string[], status: boolean) {
  const values = [...args]
  const flags: Record<string, unknown> = {}
  const seen = new Set<string>()
  const folders: string[] = []
  while (values.length) {
    const arg = values.shift()!
    if (!arg.startsWith('-')) {
      folders.push(arg)
      continue
    }
    if (seen.has(arg)) return
    seen.add(arg)
    if (arg === '--json') continue
    if (status) return
    if (['--check', '--save'].includes(arg)) continue
    if (arg === '--cleanup-merged') {
      flags['cleanupMerged'] = true
      continue
    }
    if (!assign(flags, arg, values.shift() ?? '')) return
  }
  return { flags, folders, seen }
}

export function parseCommand(args: readonly string[]): Command | typeof invalid {
  const status = args[0] === 'status'
  const collected = collect(args.slice(Number(status)), status)
  if (!collected) return invalid
  const { flags, folders, seen } = collected
  const result = v.safeParse(options, flags)
  const check = seen.has('--check')
  const save = seen.has('--save')
  if (!result.success || folders.length > 1) return invalid
  if (check ? save : !folders[0]) return invalid
  return { folder: folders[0] ?? '.', json: seen.has('--json'), save, check, status, overrides: result.output }
}

export function commandConfig(command: Command, stored: AutopilotConfig): AutopilotConfig {
  return { ...stored, ...command.overrides, concurrency: command.overrides.concurrency ?? stored.concurrency }
}
