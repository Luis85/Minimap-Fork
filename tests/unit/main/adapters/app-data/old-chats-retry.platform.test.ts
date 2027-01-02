/** remote-control/490: Die Wiederaufnahme darf keinem symbolischen Link folgen. */
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { fs, interrupted } from './old-chats-retry.testutil'

it.skipIf(process.platform === 'win32')('folgt vor dem ersten Ersetzen keinem Link auf eine leere Datei', () => {
  const { drop, read, marker, directory } = interrupted('whole')
  const saved = read()
  const other = join(directory, 'leer')
  fs.writeFileSync(other, '')
  fs.rmSync(marker)
  fs.symlinkSync(other, marker)
  expect(drop()).toBe(false)
  expect(read()).toEqual(saved)
  expect(fs.lstatSync(marker).isSymbolicLink()).toBe(true)
})
