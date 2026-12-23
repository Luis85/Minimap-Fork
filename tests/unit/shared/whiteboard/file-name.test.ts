import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { countedName, isWhiteboardName, nameFromTitle } from '@src/shared/whiteboard/file-name'

describe('Namen der Whiteboard-Dateien', () => {
  it('jeder Titel ergibt einen gültigen Namen, auch gezählt', () => {
    void fc.assert(
      fc.property(fc.string({ unit: 'binary', maxLength: 200 }), fc.integer({ min: 1, max: 1000 }), (title, count) => {
        expect(isWhiteboardName(countedName(nameFromTitle(title), count))).toBe(true)
      })
    )
    expect(['Sessions', 'a/b: c', 'con', 'nul.md', '???', ''].map(nameFromTitle)).toEqual([
      'Sessions',
      'a b c',
      '_con',
      '_nul.md',
      'Whiteboard',
      'Whiteboard'
    ])
  })
})
