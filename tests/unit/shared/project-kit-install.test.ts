/** Der Zustand des Projekt-Kits gegen die Vorlage (geteilte-domaene/11): vier Zustände, warum abweichend, was der Klick darf. */
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { kitStatus, needsReplace, type KitOnDisk } from '@src/shared/project-kit/install'
import { sampleKit } from '@tests/fakes/project-kit'

const template = sampleKit(2)
const sha256OfText = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex')
const of = (disk: KitOnDisk) => kitStatus(disk, template, sha256OfText)
const file = (text: string) => of({ kind: 'file', text })

describe('kitStatus', () => {
  it('nicht eingerichtet: Es gibt nichts zu entfernen, geschrieben würde die Fassung der App', () => {
    expect(of({ kind: 'missing' })).toEqual({
      ...{ state: 'missing', deviation: null, installed: null, offered: 2 },
      ...{ writable: true, removable: false }
    })
  })

  it('aktuell, auch mit Windows-Zeilenenden: Schreiben änderte nichts', () => {
    const current = { state: 'current', deviation: null, installed: 2, offered: 2, writable: false, removable: true }
    expect(file(template)).toEqual(current)
    expect(file(template.replaceAll('\n', '\r\n'))).toEqual(current)
  })

  it('veraltet: eine frühere Fassung, oder dieselbe mit anderem, unverändertem Text', () => {
    expect(file(sampleKit(1))).toMatchObject({ state: 'outdated', installed: 1, writable: true, removable: true })
    expect(file(sampleKit(1).replaceAll('\n', '\r\n'))).toMatchObject({ state: 'outdated' })
    expect(file(sampleKit(2, 'anders\n'))).toMatchObject({ state: 'outdated', installed: 2 })
  })

  it.each([
    ['edited', `${template}// von Hand\n`, true],
    ['edited', sampleKit(1).replace('kit")', 'fremd")'), true],
    ['newer', sampleKit(3), true],
    ['unmarked', 'console.log("eigenes Skript")\n', false],
    ['unmarked', `\n${template}`, false],
    ['unmarked', '', false]
  ])('abweichend (%s): ersetzbar nur mit Bestätigung, entfernbar nur mit Marker', (deviation, text, removable) => {
    const status = file(text)
    expect(status).toMatchObject({ state: 'modified', deviation, writable: true, removable })
    expect(needsReplace(status, 'write')).toBe(true)
  })

  it.each(['link', 'unreadable'] as const)('%s gilt als fremd: weder schreiben noch entfernen', (kind) => {
    expect(of({ kind })).toMatchObject({ state: 'modified', deviation: kind, writable: false, removable: false })
  })

  it('Bestätigung braucht nur, wer etwas verlöre, das nicht von Minimap ist', () => {
    for (const text of [template, sampleKit(1)])
      for (const action of ['write', 'remove'] as const) expect(needsReplace(file(text), action)).toBe(false)
    expect(needsReplace(file(`${template}x`), 'remove')).toBe(true)
    expect(needsReplace(file(sampleKit(3)), 'remove')).toBe(false)
  })
})
