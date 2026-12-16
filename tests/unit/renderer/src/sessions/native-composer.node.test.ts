import { describe, expect, it } from 'vitest'
import { messagesFor } from '@src/shared/i18n'
import { composerTexts } from '@src/renderer/src/sessions/native-composer'

const words = messagesFor('de')

describe('Beschriftungen der Eingabe einer nativen Session (technik/249)', () => {
  it('ohne Skills: Senden, nur Dateien mit @ und der gewöhnliche Platzhalter', () => {
    expect(composerTexts({ planning: false, skills: false }, words)).toEqual({
      send: words.nativeChat.send,
      add: words.nativeReferences.add,
      addTitle: words.nativeReferences.files + ' (@)',
      placeholder: words.nativeChat.placeholder
    })
  })

  it('mit Skills nennt Hinzufügen beides; der Plan-Modus hat eigenen Knopf und Platzhalter', () => {
    expect(composerTexts({ planning: false, skills: true }, words)).toMatchObject({
      add: words.nativeReferences.addBoth,
      addTitle: words.nativeReferences.addBoth,
      placeholder: words.nativeChat.withSkills
    })
    expect(composerTexts({ planning: true, skills: true }, words)).toMatchObject({
      send: words.nativePlan.create,
      placeholder: words.nativePlan.mode
    })
  })
})
