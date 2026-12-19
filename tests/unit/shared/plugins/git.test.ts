/**
 * Git als feste Kern-Erweiterung (architecture/130): Vertrag, Texte und der Platz in der Liste kommen aus ihrem
 * Eintrag, unter den alten Kanälen. Sie hat keinen Schalter; `worktrees` nutzt sie und startet nach ihr.
 */
import { describe, expect, it } from 'vitest'
import { contract } from '@src/shared/contract'
import { git } from '@src/shared/contract/git'
import { gitActions } from '@src/shared/contract/git-actions'
import { gitBar } from '@src/shared/contract/git-bar'
import { messagesFor } from '@src/shared/i18n'
import { corePlugins } from '@src/shared/plugins'
import { gitPlugin } from '@src/shared/plugins/git'
import { effectiveDisabled, startOrder, switchedOrder } from '@src/shared/plugins/order'
import { contractOf, settingsOf, stoppedCommands } from '@src/shared/plugins/registry'
import { worktreesPlugin } from '@src/shared/plugins/worktrees'

describe('Git als feste Kern-Erweiterung (architecture/130)', () => {
  it('steht in der Liste der Kern-Erweiterungen, fest, mit Namen aus ihrem Katalog', () => {
    expect(corePlugins.map(({ id }) => id)).toContain('git')
    expect(gitPlugin.switch).toBe('fixed')
    expect(gitPlugin.title?.(messagesFor('de'))).toBe('Git')
    expect(gitPlugin.title?.(messagesFor('en'))).toBe('Git')
    expect(settingsOf([gitPlugin])).toEqual({})
  })

  it('nimmt die Bereiche `git`, `gitActions` und `gitBar` des Vertrags mit, unter ihren Kanälen', () => {
    expect(Object.keys(contractOf([gitPlugin]))).toEqual(['git', 'gitActions', 'gitBar'])
    expect(contract.git).toBe(git)
    expect(contract.gitActions).toBe(gitActions)
    expect(contract.gitBar).toBe(gitBar)
    for (const entry of [...Object.values(git), ...Object.values(gitActions), ...Object.values(gitBar)])
      expect(entry.channel).toMatch(/^git(-bar|-actions)?\./)
  })

  it('ihr Katalog sind die Texte der Git-Leiste, in beiden Sprachen', () => {
    expect(Object.keys(gitPlugin.messages.de)).toContain('gitBar')
    expect(messagesFor('de').gitBar.toggle).toBe(gitPlugin.messages.de.gitBar.toggle)
    expect(messagesFor('en').gitBar.toggle).toBe(gitPlugin.messages.en.gitBar.toggle)
  })

  it('`worktrees` nutzt sie und startet nach ihr', () => {
    expect(worktreesPlugin.uses).toEqual(['git'])
    const { start, states } = startOrder(corePlugins)
    expect(start.indexOf('git')).toBeLessThan(start.indexOf('worktrees'))
    expect(states.get('worktrees')).toEqual({ state: 'ready' })
  })

  it('ein gespeichertes „aus“ für `git` hat keine Wirkung, auch nicht auf `worktrees` und die Befehle', () => {
    const { start, states } = switchedOrder(corePlugins, ['git'])
    expect(states.get('git')).toEqual({ state: 'ready' })
    expect(start).toContain('worktrees')
    expect(effectiveDisabled(corePlugins, ['git', 'inbox'])).toEqual(['inbox'])
    expect([...stoppedCommands(corePlugins, ['git'])]).toEqual([])
  })
})
