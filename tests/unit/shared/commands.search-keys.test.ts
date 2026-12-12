import { describe, expect, it } from 'vitest'
import { acceleratorOf } from '@src/shared/command-keys'
import { uiCommands } from '@src/shared/commands'
import { messagesFor } from '@src/shared/i18n'

const de = messagesFor('de')
const en = messagesFor('en')

describe('Strg+F im Register (suche/07, Q13)', () => {
  it('sucht Sessions im ganzen Fenster; Board, Feature Backlog und Inbox nehmen die Taste für ihren Filter', () => {
    expect(uiCommands['sessions-search']).toMatchObject({ keys: 'Mod+F', scope: 'window' })
    expect(uiCommands['sessions-search'].title(de)).toBe('Sessions suchen')
    expect(uiCommands['sessions-search'].title(en)).toBe('Search sessions')
    for (const host of ['darwin', 'win32', 'linux'] as const) {
      const keys = acceleratorOf('Mod+F', host)
      const taking = Object.entries(uiCommands).filter(
        ([, command]) => 'keys' in command && command.keys && acceleratorOf(command.keys, host) === keys
      )
      expect(taking.map(([id, command]) => `${id}@${'scope' in command ? command.scope : ''}`)).toEqual([
        'sessions-search@window',
        'features-search@features',
        'board-search@board',
        'inbox-search@inbox'
      ])
    }
  })
})
