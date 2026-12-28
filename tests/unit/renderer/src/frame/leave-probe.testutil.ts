/**
 * Ansichten mit Entwürfen für die Rückfrage vor dem Verlassen (oberflaechen-architektur/23): Jede führt Buch, wonach sie
 * gefragt wurde, und der Test bestimmt ihre Antwort. Das Produkt hat noch keine Ansicht mit `leave`.
 */
import * as v from 'valibot'
import type { EditGuard } from '@src/renderer/src/explorer/edit-guard'
import type { LeaveDecision, LeaveHold, LeaveReason, ViewPart } from '@src/renderer/src/frame/view-contract'
import type { RegisteredView } from '@src/renderer/src/frame/view-register'
import type { PluginView } from '@src/shared/plugins/define'

type Params = Record<string, unknown>
interface Call {
  readonly contents: readonly Params[]
  readonly why: LeaveReason
}

const keyOf = (params: Params): string => JSON.stringify(params)
/** Lässt anstehende Fortsetzungen laufen, ohne echte Zeit. */
export async function settle(): Promise<void> {
  for (let turn = 0; turn < 40; turn++) await Promise.resolve()
}

/** Eine Ansicht mit Entwürfen. `log` sammelt über Ansichten hinweg, was in welcher Folge wirkt. */
export function draftView(type: string, spec: Partial<PluginView> = {}, log: string[] = []) {
  const drafts = new Set<string>()
  const calls: Call[] = []
  const name = type.split('.')[1]!
  let hold: LeaveHold | undefined
  const save = (params: Params): LeaveDecision => ({
    save: async () => {
      log.push(`${name}:save`)
      drafts.delete(keyOf(params))
      return true
    }
  })
  const discard = (params: Params): LeaveDecision => ({
    finish: () => {
      log.push(`${name}:discard`)
      drafts.delete(keyOf(params))
    }
  })
  const state = {
    log,
    calls,
    save,
    discard,
    write: (params: Params = {}) => void drafts.add(keyOf(params)),
    has: (params: Params = {}) => drafts.has(keyOf(params)),
    hold: () => hold!,
    /** Was `leave` antwortet; Vorgabe ist Speichern. */
    respond: async (contents: readonly Params[], _why: LeaveReason): Promise<readonly LeaveDecision[] | 'stay'> =>
      contents.map(save),
    unsaved: (params: Params): boolean => drafts.has(keyOf(params)),
    /** Eine Antwort, die auf den Test wartet, wie eine stehende Rückfrage. */
    held() {
      let answer = (_decisions: readonly LeaveDecision[] | 'stay'): void => undefined
      state.respond = () => new Promise((resolve) => (answer = resolve))
      return (decisions: readonly LeaveDecision[] | 'stay') => answer(decisions)
    }
  }
  const part: ViewPart = {
    load: async () => ({ default: {} }),
    unsaved: (params) => state.unsaved(params as Params),
    leave(contents, why, given) {
      hold = given
      calls.push({ contents: contents as Params[], why })
      return state.respond(contents as Params[], why)
    }
  }
  const view: RegisteredView = {
    ...part,
    type,
    plugin: type.split('.')[0]!,
    spec: { regions: ['main'], title: () => name, stored: false, ...spec }
  }
  return Object.assign(state, { view })
}

/** Eine offene Datei im Editor, in der man weitertippen kann: ungespeichert, solange `text` nicht `disk` ist. */
export function typedFile(path: string, text = '', storage = { disk: '' }) {
  const file = {
    text,
    get disk() {
      return storage.disk
    },
    set disk(value: string) {
      storage.disk = value
    },
    discarded: [] as string[]
  }
  const save = async (): Promise<boolean> => ((file.disk = file.text), true)
  const guard: EditGuard = {
    path,
    name: path,
    isDirty: () => file.text !== file.disk,
    canAutoSave: () => false,
    save,
    autoSave: save,
    snapshot: () => ({ draft: file.text, base: { text: file.disk, hash: null } }),
    discardDraft: () => void file.discarded.push(file.text),
    draftRevision: async () => 'r1'
  }
  return Object.assign(file, { guard })
}

/** Ein `save`, das auf den Test wartet; `done` lässt es gelingen. */
export function slowSave(saved: () => void) {
  let done = (): void => undefined
  const save = () => new Promise<boolean>((resolve) => (done = () => (saved(), resolve(true))))
  return { decision: { save } satisfies LeaveDecision, done: () => done() }
}

/** Eine Ansicht für Dateien im Feld mit dieser Endung, unter dem heutigen Namen `file`. */
export const fileView = (type: string, ending: string, log?: string[]) => {
  const probe = draftView(type, { regions: ['pane'], name: 'file', params: v.object({ path: v.string() }) }, log)
  return Object.assign(probe, {
    view: { ...probe.view, takes: (params: unknown) => (params as { path: string }).path.endsWith(ending) }
  })
}
