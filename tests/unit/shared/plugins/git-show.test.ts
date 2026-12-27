/** Zeigen einer Datei eines Worktrees im Katalog (git/13): Wirkung, Stufe, Eingabe, Gründe. */
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { traitsOf } from '@src/shared/agent-api/define-operation'
import { reasonWords } from '@src/shared/agent-api/reason-words'
import { de } from '@src/shared/i18n/de'
import { en } from '@src/shared/i18n/en'
import { gitShowWorktreeFile as show } from '@src/shared/plugins/git/show-operations'

it('navigate mit der Stufe Ansicht (E121), ohne eigenes Werkzeug', () => {
  expect(show).toMatchObject({ id: 'git.show-worktree-file', access: 'view', effect: 'navigate' })
  expect(traitsOf(show)).toMatchObject({ mcpTool: false, humanOnly: false, destructive: false })
})

it('verlangt Worktree, Datei und Feld; das Beispiel ist gültig', () => {
  expect(v.safeParse(show.input, { ...show.example, window: 'w' }).success).toBe(true)
  const { slot: _slot, ...rest } = show.example as Record<string, string>
  for (const wrong of [rest, { ...show.example, slot: '../p1' }, { ...show.example, root: '/tree' }])
    expect(v.safeParse(show.input, wrong).success).toBe(false)
})

it('jeder Grund steht in der Beschreibung und hat ein Wort in beiden Sprachen', () => {
  for (const reason of Object.keys(show.reasons)) {
    expect(show.description).toContain(reason)
    for (const messages of [de, en]) expect(reasonWords(messages)[reason], reason).toBeTruthy()
  }
})
