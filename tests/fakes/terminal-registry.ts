/* Der Test ersetzt den Zusammenbau, nicht die Besitzprüfung. */
import { createTerminals } from '@src/main/terminal/terminals'
import { createSessionOwnership } from '@src/main/providers'

type Parts = Parameters<typeof createTerminals>[0]
export function testTerminals({
  ownership = createSessionOwnership(),
  ...parts
}: Omit<Parts, 'ownership'> & Partial<Pick<Parts, 'ownership'>>) {
  return createTerminals({ ...parts, ownership })
}
