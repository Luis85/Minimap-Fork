import type { MenuItemConstructorOptions } from 'electron'
import { expect, it } from 'vitest'
import { menuTemplate } from '@src/main/adapters/electron/menu-template'
import { actions, items, noPage, pageOf, state } from './menu-template.testutil'
it.each(['darwin', 'linux', 'win32'] as const)(
  'zeigt Über und Updates einmal nebeneinander, lokal ausgeschaltet (%s)',
  (host) => {
    const template = menuTemplate(host, actions, state('de'), pageOf)
    const menu = template.find(({ role }) => role === (host === 'darwin' ? 'appMenu' : 'help'))!
    const entries = menu.submenu as MenuItemConstructorOptions[]
    const index = entries.findIndex(({ id }) => id === 'about')
    expect(index).toBeGreaterThanOrEqual(0)
    const ids = ['check-updates', 'update-automatically', 'update-prereleases']
    expect(entries.slice(index + 1, index + 4).map(({ id }) => id)).toEqual(ids)
    const local = items(template).filter(({ id }) => id && ids.includes(id))
    expect(local.map(({ enabled }) => enabled)).toEqual([false, false, false])
    const updates = { automatic: true, prereleases: false }
    const release = items(menuTemplate(host, actions, state('en', { updates }), pageOf)).filter(
      ({ id }) => id && ids.includes(id)
    )
    expect(release).toMatchObject([
      { enabled: true, label: 'Check for Updates…' },
      { enabled: true, type: 'checkbox', checked: true },
      { enabled: true, type: 'checkbox', checked: false }
    ])
    release[0]!.click!(undefined as never, undefined, undefined as never)
    expect(actions.run).toHaveBeenCalledWith(noPage, 'check-updates')
  }
)
