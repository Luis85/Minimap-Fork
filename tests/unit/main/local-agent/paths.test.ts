// Pfade vom Modell als Eintrag im Arbeitsordner (G4), auch unter den Regeln von Windows.
import { describe, expect, it } from 'vitest'
import { entryOf, pathRulesOf } from '@src/main/local-agent/paths'
import { absolutePath } from '@src/shared/brands'

describe('entryOf (ollama-integration/05, G4)', () => {
  it('nimmt unter Windows einen absoluten Pfad im Arbeitsordner ohne Groß und klein', () => {
    const folder = absolutePath('C:\\Arbeit\\Projekt')
    expect(entryOf(folder, 'c:\\arbeit\\projekt\\src\\A.ts', false, 'win32')).toBe('src/A.ts')
    expect(entryOf(folder, 'C:/ARBEIT/Projekt/README.md', false, 'win32')).toBe('README.md')
    expect(entryOf(folder, 'c:\\arbeit\\projekt', true, 'win32')).toBe('')
    expect(entryOf(folder, 'src\\a.ts', false, 'win32')).toBe('src/a.ts')
  })

  it('weist unter Windows Pfade außerhalb weiter ab, auch über `..`', () => {
    const folder = absolutePath('C:\\Arbeit\\Projekt')
    for (const path of ['c:\\arbeit\\anders\\a.ts', 'C:\\Arbeit\\Projekt\\..\\a.ts', 'D:\\Arbeit\\Projekt\\a.ts']) {
      expect(entryOf(folder, path, false, 'win32')).toEqual({ reason: 'outside' })
    }
  })

  it('erkennt die Regeln an der Form des Arbeitsordners', () => {
    expect(pathRulesOf('C:\\Arbeit')).toBe('win32')
    expect(pathRulesOf('d:/arbeit')).toBe('win32')
    expect(pathRulesOf('\\\\server\\share\\arbeit')).toBe('win32')
    expect(pathRulesOf('/Users/arbeit')).toBe('posix')
    // Ohne Angabe gilt die Form des Arbeitsordners.
    expect(entryOf(absolutePath('C:\\Arbeit'), 'c:\\arbeit\\a.ts', false)).toBe('a.ts')
    expect(entryOf(absolutePath('/Arbeit'), '/arbeit/a.ts', false)).toEqual({ reason: 'outside' })
  })

  it('vergleicht unter Linux und macOS die Schreibung genau', () => {
    const folder = absolutePath('/Arbeit/projekt')
    expect(entryOf(folder, '/Arbeit/projekt/a.ts', false, 'posix')).toBe('a.ts')
    expect(entryOf(folder, '/arbeit/projekt/a.ts', false, 'posix')).toEqual({ reason: 'outside' })
    expect(entryOf(folder, '/arbeit/projekt/a.ts', false, 'darwin')).toEqual({ reason: 'outside' })
  })
})
