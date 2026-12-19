import { describe, expect, it } from 'vitest'
import { de } from '@src/shared/i18n/de'
import { entryOf, pageContext, pageLabel, pageQuote, quickActions } from '@src/renderer/src/sessions/page-context'

const words = de.sidebar.pageContext

describe('pageContext', () => {
  it('nennt Datei und Pfad und bietet Erklären und Prüfen an', () => {
    const context = pageContext({ kind: 'file', subject: 'src/app.ts', file: 'src/app.ts' })
    expect(pageLabel(context, words)).toBe('Datei · src/app.ts')
    expect(quickActions(context)).toEqual(['explainFile', 'reviewFile'])
    expect(context.file).toBe('src/app.ts')
  })

  it('bietet auf dem Board das nächste Ticket und den Stand des Features an', () => {
    const context = pageContext({ kind: 'board', subject: '.scratch/suche' })
    expect(quickActions(context)).toEqual(['nextTicket', 'featureStatus'])
  })

  it('gibt dem Auftrag Seite und gemeldeten Zustand als Zeilen mit', () => {
    const context = pageContext({ kind: 'features', subject: 'Epic A' }, ['Filter: offen'])
    expect(pageQuote(context, words)).toBe('Was ich gerade sehe:\nFeature Backlog · Epic A\nFilter: offen')
  })

  it('kürzt den Kontext auf die Länge eines Zitats', () => {
    const context = pageContext({ kind: 'page' }, ['x'.repeat(5000)])
    expect(pageQuote(context, words)).toHaveLength(4096)
  })
})

describe('entryOf', () => {
  it('macht einen Pfad in der Umgebung relativ und lässt einen relativen stehen', () => {
    expect(entryOf('C:\\repo\\src\\a.ts', 'C:\\repo')).toBe('src/a.ts')
    expect(entryOf('/repo/src/a.ts', '/repo/')).toBe('src/a.ts')
    expect(entryOf('src/a.ts', '/repo')).toBe('src/a.ts')
  })

  it('gibt für eine Datei außerhalb der Umgebung keinen Verweis', () => {
    expect(entryOf('/other/a.ts', '/repo')).toBeUndefined()
    expect(entryOf('/repository/a.ts', '/repo')).toBeUndefined()
    expect(entryOf('/repo/a.ts', undefined)).toBeUndefined()
  })
})
