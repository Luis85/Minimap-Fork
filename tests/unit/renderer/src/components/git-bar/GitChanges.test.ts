import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { contract } from '@src/shared/contract'
import type { GitAction } from '@src/shared/git/git-actions'
import type { WorkingChange, WorkingState } from '@src/shared/git/working-changes'
import { useGitActionsStore } from '@src/renderer/src/stores/git-actions'
import GitChanges from '@src/renderer/src/components/git-bar/GitChanges.vue'

vi.mock('@src/renderer/src/errors/report-error', () => ({ reportError: vi.fn() }))

const change = (path: string, rest: Partial<WorkingChange> = {}): WorkingChange => ({
  path,
  from: null,
  change: 'modified',
  staging: 'unstaged',
  staged: null,
  unstaged: null,
  ...rest
})

const state: WorkingState = {
  head: 'a'.repeat(40),
  branch: 'main',
  upstream: 'origin/main',
  changes: [
    change('konflikt.md', { change: 'conflict' }),
    change('halb.ts', { staging: 'partly' }),
    change('neu-name.ts', { change: 'renamed', from: 'alt-name.ts', staging: 'staged' }),
    change('frisch.txt', { change: 'untracked' })
  ]
}

let unmount: (() => void) | undefined
afterEach(() => {
  unmount?.()
  unmount = undefined
})

function mountChanges(workingState: WorkingState = state) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const mounted = mountWithApp(GitChanges, {
    pinia,
    props: { state: workingState, shownDiff: undefined }
  })
  unmount = () => mounted.wrapper.unmount()
  const { api } = mounted
  api.answer(contract.gitActions.run, () => ({ ok: true }))
  api.answer(contract.gitBar.workingState, () => ({ ok: true, ...workingState }))
  return { wrapper: mounted.wrapper, api }
}

const ranActions = (api: ReturnType<typeof mountChanges>['api']): GitAction[] =>
  api.gitActions.run.mock.calls.map(([{ action }]) => action)

describe('GitChanges (git-integration/05)', () => {
  it('trennt „Vorgemerkt“ und „Geändert“ mit Anzahl; teils vorgemerkte Dateien stehen in beiden', () => {
    const { wrapper } = mountChanges()
    expect(wrapper.get('.group-staged .caption').text()).toBe('Vorgemerkt')
    expect(wrapper.get('.group-staged .count').text()).toBe('2')
    expect(wrapper.get('.group-unstaged .caption').text()).toBe('Geändert')
    expect(wrapper.get('.group-unstaged .count').text()).toBe('2')
    expect(wrapper.findAll('.files-staged .file-row').map((r) => r.attributes('title'))).toEqual([
      'halb.ts',
      'neu-name.ts'
    ])
    expect(wrapper.findAll('.files-unstaged .file-row').map((r) => r.attributes('title'))).toEqual([
      'halb.ts',
      'frisch.txt'
    ])
  })

  it('＋ und − an einer Datei merken die ganze Datei vor bzw. nehmen sie (bei Umbenennung samt altem Namen) zurück', async () => {
    const { wrapper, api } = mountChanges()
    const unstagedButtons = wrapper.findAll('.files-unstaged .stage-button')
    expect(unstagedButtons[0]!.attributes('aria-label')).toBe('Vormerken')
    await unstagedButtons[1]!.trigger('click')
    await flushPromises()

    const stagedButtons = wrapper.findAll('.files-staged .stage-button')
    expect(stagedButtons[1]!.attributes('aria-label')).toBe('Zurücknehmen')
    await stagedButtons[1]!.trigger('click')
    await flushPromises()

    expect(ranActions(api)).toEqual([
      { kind: 'stage', paths: ['frisch.txt'] },
      { kind: 'unstage', paths: ['neu-name.ts', 'alt-name.ts'] }
    ])
  })

  it('„Alle vormerken“ und „Alle zurücknehmen“ an den Gruppenköpfen treffen alle Dateien der Gruppe', async () => {
    const { wrapper, api } = mountChanges()
    const stageAll = wrapper.get('.group-unstaged .stage-button')
    const unstageAll = wrapper.get('.group-staged .stage-button')
    expect(stageAll.attributes('aria-label')).toBe('Alle vormerken')
    expect(unstageAll.attributes('aria-label')).toBe('Alle zurücknehmen')

    await stageAll.trigger('click')
    await flushPromises()
    await unstageAll.trigger('click')
    await flushPromises()

    expect(ranActions(api)).toEqual([
      { kind: 'stage', paths: ['halb.ts', 'frisch.txt'] },
      { kind: 'unstage', paths: ['halb.ts', 'neu-name.ts', 'alt-name.ts'] }
    ])
  })

  it('Konflikte haben keinen Vormerken-Knopf; während einer laufenden Aktion sind die Knöpfe gesperrt', async () => {
    const { wrapper } = mountChanges()
    expect(wrapper.findAll('.files-conflicts .stage-button')).toHaveLength(0)

    useGitActionsStore().running = { requestId: 1, action: { kind: 'fetch' }, output: '', open: false }
    await flushPromises()
    for (const button of wrapper.findAll('.stage-button')) {
      expect(button.attributes('disabled')).toBeDefined()
    }
  })
})
