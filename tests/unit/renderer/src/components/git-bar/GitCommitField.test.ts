import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { contract } from '@src/shared/contract'
import type { GitAction } from '@src/shared/git/git-actions'
import type { WorkingChange, WorkingState } from '@src/shared/git/working-changes'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'
import { useGitCheckoutStore } from '@src/renderer/src/stores/git-checkout'
import GitCommitField from '@src/renderer/src/components/git-bar/GitCommitField.vue'

vi.mock('@src/renderer/src/errors/report-error', () => ({ reportError: vi.fn() }))

const HEAD = 'a'.repeat(40)
const stagedFile = (path: string): WorkingChange => ({
  path,
  from: null,
  change: 'modified',
  staging: 'staged',
  staged: { added: 1, deleted: 0 },
  unstaged: null
})

const stateOf = (overrides: Partial<WorkingState> = {}): WorkingState => ({
  head: HEAD,
  branch: 'main',
  upstream: 'origin/main',
  changes: [stagedFile('a.ts'), stagedFile('b.ts')],
  ...overrides
})

let unmount: (() => void) | undefined
afterEach(() => {
  unmount?.()
  unmount = undefined
})

function mountField(state: WorkingState = stateOf()) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const mounted = mountWithApp(GitCommitField, { pinia, props: { state } })
  unmount = () => mounted.wrapper.unmount()
  const { api } = mounted
  api.answer(contract.gitActions.run, () => ({ ok: true }))
  api.answer(contract.gitBar.workingState, () => ({ ok: true, ...stateOf({ changes: [] }) }))
  api.answer(contract.gitBar.history, () => ({ ok: true, line: [], more: false }))
  return { wrapper: mounted.wrapper, api }
}

const ranActions = (api: ReturnType<typeof mountField>['api']): GitAction[] =>
  api.gitActions.run.mock.calls.map(([{ action }]) => action)

describe('GitCommitField (git-integration/05)', () => {
  it('zeigt „Commit (n)“ erst mit Nachricht und vorgemerkten Dateien aktiv; Klick committet und leert das Feld', async () => {
    const { wrapper, api } = mountField()
    const main = wrapper.get('[data-command="git-commit"]')
    expect(main.text()).toBe('Commit (2)')
    expect(main.attributes('disabled')).toBeDefined()

    const textarea = wrapper.get('textarea.commit-message')
    await textarea.setValue('  Leiste: Commit-Feld  ')
    expect(main.attributes('disabled')).toBeUndefined()

    await main.trigger('click')
    await flushPromises()
    expect(ranActions(api)).toEqual([{ kind: 'commit', message: 'Leiste: Commit-Feld' }])
    expect((textarea.element as HTMLTextAreaElement).value).toBe('')
    expect(api.gitBar.workingState).toHaveBeenCalled()
    expect(api.gitBar.history).toHaveBeenCalled()
  })

  it('ohne vorgemerkte Dateien bleibt Commit auch mit Nachricht gesperrt', async () => {
    const { wrapper } = mountField(stateOf({ changes: [] }))
    expect(wrapper.get('[data-command="git-commit"]').text()).toBe('Commit')
    await wrapper.get('textarea.commit-message').setValue('Nachricht')
    expect(wrapper.get('[data-command="git-commit"]').attributes('disabled')).toBeDefined()
  })

  it('Mod+Enter im Textfeld committet nur, wenn Commit erlaubt ist', async () => {
    const { wrapper, api } = mountField()
    const textarea = wrapper.get('textarea.commit-message')
    await textarea.trigger('keydown', { key: 'Enter', ctrlKey: true })
    await flushPromises()
    expect(api.gitActions.run).not.toHaveBeenCalled()

    await textarea.setValue('Schnell-Commit')
    await textarea.trigger('keydown', { key: 'Enter', ctrlKey: true })
    await flushPromises()
    expect(ranActions(api)).toEqual([{ kind: 'commit', message: 'Schnell-Commit' }])
  })

  it('der Pfeil öffnet das Menü mit Commit, „Commit & Push“ und Amend; „Commit & Push“ committet und pusht', async () => {
    const { wrapper, api } = mountField()
    await wrapper.get('.commit-actions .more').trigger('click')
    const menu = wrapper.get('[role="menu"]')
    expect(menu.findAll('[role="menuitem"]').map((item) => item.attributes('data-command'))).toEqual([
      'git-commit',
      'git-commit-push',
      'git-amend'
    ])
    expect(menu.get('[data-command="git-commit-push"]').attributes('aria-disabled')).toBe('true')
    await menu.get('[data-command="git-commit-push"]').trigger('click')
    expect(api.gitActions.run).not.toHaveBeenCalled()

    await wrapper.get('textarea.commit-message').setValue('Änderung')
    await menu.get('[data-command="git-commit-push"]').trigger('click')
    await flushPromises()
    expect(ranActions(api)).toEqual([{ kind: 'commit', message: 'Änderung' }, { kind: 'push' }])
    expect(wrapper.find('[role="menu"]').exists()).toBe(false)
  })

  it('Amend ist mit vorgemerkten Dateien auch ohne Nachricht aktiv, ohne HEAD aber gesperrt', async () => {
    const { wrapper } = mountField(stateOf({ head: null }))
    await wrapper.get('.commit-actions .more').trigger('click')
    expect(wrapper.get('[data-command="git-amend"]').attributes('aria-disabled')).toBe('true')

    await wrapper.setProps({ state: stateOf({ head: HEAD }) })
    expect(wrapper.get('[data-command="git-amend"]').attributes('aria-disabled')).toBeUndefined()
  })

  it('Amend auf einem gepushten Commit fragt vorher mit „Force Push“ nach', async () => {
    const { wrapper, api } = mountField()
    useGitCheckoutStore().checkout = { changes: 2, conflicts: 0, ahead: 0, behind: 0, operation: null }
    const dialogs = useDialogsStore()

    await wrapper.get('.commit-actions .more').trigger('click')
    await wrapper.get('[data-command="git-amend"]').trigger('click')
    await flushPromises()

    expect(dialogs.question?.title).toBe('Gepushten Commit ändern?')
    expect(dialogs.question?.body).toContain('Force Push')
    expect(dialogs.question?.destructive).toBe(true)

    dialogs.answer(false)
    await flushPromises()
    expect(api.gitActions.run).not.toHaveBeenCalled()

    await wrapper.get('.commit-actions .more').trigger('click')
    await wrapper.get('[data-command="git-amend"]').trigger('click')
    await flushPromises()
    dialogs.answer(true)
    await flushPromises()
    expect(ranActions(api)).toEqual([{ kind: 'amend' }])
  })

  it('zeigt ein Scheitern als Wort mit Git-Meldung im Tooltip', async () => {
    const { wrapper, api } = mountField()
    api.answer(contract.gitActions.run, () => ({ ok: false, reason: 'failed', gitMessage: 'hook declined' }))
    await wrapper.get('textarea.commit-message').setValue('Test')
    await wrapper.get('[data-command="git-commit"]').trigger('click')
    await flushPromises()

    const status = wrapper.get('.commit-failure')
    expect(status.text()).toContain('Commit')
    expect(status.attributes('title')).toBe('hook declined')
  })
})
