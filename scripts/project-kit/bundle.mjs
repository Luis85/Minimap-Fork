// Bündelt das Projekt-Kit zu einer lesbaren Datei ohne Abhängigkeiten (geteilte-domaene/10, ADR 0055). Die Vorlage liegt
// im Repository und in der gepackten App; tests/unit/scripts/project-kit.test.ts prüft, dass sie zum Quelltext passt.
import { createHash } from 'node:crypto'
import { KIT_FILE, KIT_VERSION, kitHeadLine } from '../../src/shared/project-kit/head.ts'
import { readableBundle } from '../lib/readable-bundle.mjs'

/**
 * Der Ort der Vorlage. Die Endung `.txt`, weil sie hier Daten ist: Kein Prüfer dieses Repositorys liest sie als Quelltext,
 * und niemand startet sie an diesem Ort (sie nähme `packages/` für das Projekt).
 */
export const KIT_TEMPLATE = 'packages/project-kit/kit.mjs.txt'

const ABOUT = `/* eslint-disable */
//
// Fragt dieses Projekt ohne Minimap ab: node ${KIT_FILE} hilfe
// Liest nur. Schreibt nichts, startet nichts, öffnet keine Verbindung. Braucht Node ab Version 20, sonst nichts.
// Von Minimap erzeugt; eine Änderung von Hand passt nicht mehr zur Prüfsumme.`

/** Der Text der Vorlage und die Module, aus denen ihr Code stammt (Pfade mit `/`). */
export async function bundleProjectKit() {
  const { content, modules } = await readableBundle('scripts/package/project-kit-entry.ts', ABOUT)
  const checksum = createHash('sha256').update(content).digest('hex')
  return { code: `${kitHeadLine(KIT_VERSION, checksum)}\n${content}`, modules }
}
