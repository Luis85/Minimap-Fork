import { it, expect } from 'vitest'
import { exportTable } from '@src/renderer/src/preview/table-export'

it('maskiert Trennzeichen, Anführungszeichen und Zeilenumbrüche für CSV und TSV', () => {
  const rows = [
    ['Titel', 'Inhalt', 'Leer'],
    ['A, B', '"Wert"', ''],
    ['A\tB', 'C\nD', '']
  ]
  expect(exportTable(rows, 'csv')).toBe('Titel,Inhalt,Leer\r\n"A, B","""Wert""",\r\nA\tB,"C\nD",')
  expect(exportTable(rows, 'tsv')).toBe('Titel\tInhalt\tLeer\r\nA, B\t"""Wert"""\t\r\n"A\tB"\t"C\nD"\t')
})
it('behält leere Zellen und maskiert senkrechte Striche und Rückstriche in Markdown', () => {
  expect(
    exportTable(
      [
        ['A', 'B'],
        ['x|y\\z', '']
      ],
      'markdown'
    )
  ).toBe('| A | B |\n| --- | --- |\n| x\\|y\\\\z |  |')
})
