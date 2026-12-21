import { expect, it, vi } from 'vitest'
import * as v from 'valibot'
import { absolutePath } from '@src/shared/brands'
import { outsideImport } from '@src/shared/contract/outside-import'
import { defaultImportOptions, type ImportItem, type ImportState } from '@src/shared/outside-import'
import { createImports } from '@src/main/outside-file-sync'
import { WindowScope } from '@src/main/page/window-scope'

const root = absolutePath('/a')
const options = defaultImportOptions()
const item: ImportItem = {
  source: '/b/datei',
  target: 'datei',
  sourceStamp: '1',
  targetStamp: '',
  size: 1,
  directory: false,
  conflict: 'none',
  git: 'unknown',
  sensitive: false,
  status: 'pending'
}
function setup() {
  const scope = new WindowScope(vi.fn())
  const state: ImportState = { runs: [], profiles: [], budget: 10 }
  const result = async () => ({ value: true })
  const execute = vi.fn(result)
  const store = {
    state: async () => ({ value: state }),
    execute,
    resume: result,
    undo: result,
    saveProfile: result,
    removeProfile: result,
    setBudget: result,
    dispose: vi.fn()
  }
  const imports = createImports({
    store,
    files: {
      async scan(_env, _paths, _options, _signal, emit) {
        emit([{ ...item }])
        return { value: true }
      },
      async plan(_env, items) {
        return { value: items }
      }
    },
    git: async () => {}
  })
  const session = imports.session(scope, root)
  return { imports, scope, session, execute, state }
}
it('akzeptiert weder Pfade als Scanauftrag noch negative Seiten', () => {
  expect(v.is(outsideImport.scan.input, { paths: ['/b'], options })).toBe(false)
  expect(v.is(outsideImport.page.input, { id: 'id', offset: -1 })).toBe(false)
})
it('bindet die Freigabe an Seite und Ordner und beendet sie beim Neuladen', async () => {
  const { imports, scope, session } = setup()
  const { token } = session.grant(['/b'])
  const scan = { token, options }
  expect(await imports.session(new WindowScope(vi.fn()), root).scan(scan)).toEqual({ reason: 'denied' })
  expect(await imports.session(scope, absolutePath('/c')).scan(scan)).toEqual({ reason: 'denied' })
  scope.reload()
  expect(await session.scan(scan)).toEqual({ reason: 'denied' })
})
it('erlaubt nur den zuletzt berechneten Plan und verbraucht ihn einmal', async () => {
  const { session, execute } = setup()
  const scan = { ...session.grant(['/b']), options }
  const old = await session.scan(scan)
  const current = await session.scan(scan)
  if ('reason' in current || 'reason' in old) throw Error()
  expect(session.page({ id: old.value, offset: 0 })).toEqual({ reason: 'expired' })
  const id = current.value
  await vi.waitFor(() =>
    expect(session.page({ id, offset: 0 })).toMatchObject({ value: { items: [item], done: true } })
  )
  const request = { id, decisions: [{ index: 0, choice: 'ask' as const, confirmed: false }] }
  expect(await session.start(request)).toHaveProperty('value')
  expect(await session.start(request)).toEqual({ reason: 'expired' })
  expect(execute).toHaveBeenCalledTimes(1)
})
