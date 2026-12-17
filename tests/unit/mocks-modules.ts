/**
 * Für die Projekte ohne Isolation (`setup-dom.ts`, `setup-renderer-node.ts`, technik/249): ob die laufende Testdatei
 * Module durch Attrappen ersetzt (`vi.mock`, `vi.doMock`). Eine solche Datei braucht frische Module, sonst hingen davor
 * geladene noch am echten Modul, und danach bekäme die nächste Datei ihre Attrappen.
 */
import { expect } from 'vitest'

// Die Tests der Oberfläche kennen keine Node-Typen (tsconfig.web.json); `process.getBuiltinModule` gibt es seit Node 22.
declare const process: {
  getBuiltinModule(id: 'node:fs'): { readFileSync(path: string, encoding: 'utf8'): string }
}

export function mocksModules(): boolean {
  const path = expect.getState().testPath
  if (path === undefined) throw new Error('Keine laufende Testdatei')
  return /\bvi\.(doMock|mock)\(/.test(process.getBuiltinModule('node:fs').readFileSync(path, 'utf8'))
}
