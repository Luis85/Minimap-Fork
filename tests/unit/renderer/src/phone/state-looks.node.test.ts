/** Die Liste der Stände (remote-control/133): Zu jedem Zeichen gehört in beiden Sprachen ein Wort, keine zwei sind gleich. */
import { expect, it } from 'vitest'
import { startMessagesFor } from '@src/shared/i18n/start'
import { remoteText } from '@src/shared/i18n/remote'
import { chatLooks, checkLooks, pullLooks, unapprovedLook } from '@src/renderer/src/phone/state-looks'

it.each(['de', 'en'] as const)('nennt jeden Stand auch als Wort (%s)', (language) => {
  const t = remoteText(language)
  const lists: [object, Record<string, string>][] = [
    [chatLooks, startMessagesFor(language).status.session],
    [pullLooks, t.autopilot.state],
    [checkLooks, t.pulls.check]
  ]
  for (const [looks, words] of lists) {
    const said = Object.keys(looks).map((state) => words[state])
    expect(said.every(Boolean)).toBe(true)
    expect(new Set(said).size).toBe(said.length)
  }
  expect(t.agents.unapproved).toBeTruthy()
})

it('unterscheidet die Stände eines Chats auch ohne Farbe', () => {
  const icons = [...Object.values(chatLooks), unapprovedLook].map(({ icon }) => icon)
  expect(new Set(icons).size).toBe(icons.length)
})
