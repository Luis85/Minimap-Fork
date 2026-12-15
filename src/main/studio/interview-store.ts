import { isDeepStrictEqual } from 'node:util'
import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import { interviewState, type InterviewState, type InterviewFailure } from '../../shared/contract/interviews'
import { filledPath } from '../../shared/contract/values'
import { APP_FILES, type AppData } from '../ports/app-data'

const folder = v.strictObject({
  path: filledPath,
  revision: v.pipe(v.number(), v.safeInteger(), v.minValue(0)),
  state: interviewState,
  grants: v.record(v.pipe(v.string(), v.uuid()), v.pipe(v.string(), v.nonEmpty()))
})
type Folder = v.InferOutput<typeof folder>
const profile = v.strictObject({
  folders: v.pipe(
    v.array(folder),
    v.check((items) => new Set(items.map((item) => item.path)).size === items.length)
  )
})
const reasons = { io: 'failed', corrupt: 'corrupt', 'unsupported-version': 'newer' } as const
const file = APP_FILES.interviews

function initial(path: AbsolutePath): Folder {
  return {
    path,
    revision: 0,
    state: { interviews: [], defaultActor: 'alex', initiative: { alex: 'active', robin: 'active', sam: 'note' } },
    grants: {}
  }
}

function loadFolder(
  data: AppData,
  path: AbsolutePath
): { own: Folder; folders: Folder[]; original: unknown } | InterviewFailure {
  const read = data.readChecked(file)
  if (!read.ok) return { reason: reasons[read.reason] }
  const parsed = v.safeParse(profile, read.value ?? { folders: [] })
  if (!parsed.success) return { reason: 'corrupt' } as const
  const folders = parsed.output.folders
  const own = folders.find((f) => f.path === path) ?? initial(path)
  if (!folders.includes(own)) folders.push(own)
  return { own, folders, original: read.value }
}

function writeFolder(data: AppData, original: unknown, folders: Folder[]): { saved: true } | InterviewFailure {
  let saved = false
  try {
    data.update(
      file,
      (current) => {
        if (!isDeepStrictEqual(current, original)) return undefined
        saved = true
        return { folders }
      },
      { onCorrupt: 'preserve' }
    )
  } catch {
    return { reason: 'failed' } as const
  }
  return saved ? { saved: true } : ({ reason: 'conflict' } as const)
}

type Snapshot = { revision: number; state: InterviewState }

/** Freigaben gehören ausschließlich dem Hauptprozess. Der Renderer erhält nur den Arbeitsstand. */
export function interviewStore(data: AppData, path: AbsolutePath) {
  function load(): Snapshot | InterviewFailure {
    const result = loadFolder(data, path)
    if ('reason' in result) return result
    const { state, revision } = result.own
    return { state, revision }
  }
  function save({ state, revision }: Snapshot): { revision: number } | InterviewFailure {
    const result = loadFolder(data, path)
    if ('reason' in result) return result
    const { own, original, folders } = result
    if (own.revision !== revision) return { reason: 'conflict' }
    for (const id of Object.keys(own.grants)) {
      const before = own.state.interviews.find((t) => t.id === id)
      const after = state.interviews.find((t) => t.id === id)
      if (!before || !after || before.actor !== after.actor || before.turns[0]?.text !== after.turns[0]?.text)
        delete own.grants[id]
    }
    own.state = state
    own.revision++
    const written = writeFolder(data, original, folders)
    return 'reason' in written ? written : { revision: own.revision }
  }
  function authorize(
    id: string,
    provider: string,
    revision: number,
    approve: boolean,
    critique: boolean
  ):
    | {
        talk: InterviewState['interviews'][number]
        initiative: InterviewState['initiative']['alex']
        approved: boolean
      }
    | InterviewFailure {
    const result = loadFolder(data, path)
    if ('reason' in result) return result
    const { own, original, folders } = result
    if (own.revision !== revision) return { reason: 'conflict' } as const
    const talk = own.state.interviews.find((t) => t.id === id)
    if (!talk || !talk.turns.length || talk.pending === critique) return { reason: 'invalid' }
    if (!critique && talk.turns.at(-1)?.role !== 'user') return { reason: 'invalid' }
    if (approve) {
      own.grants[id] = provider
      const written = writeFolder(data, original, folders)
      if ('reason' in written) return written
    }
    return { talk, initiative: own.state.initiative[talk.actor], approved: own.grants[id] === provider }
  }
  return { load, save, authorize }
}
