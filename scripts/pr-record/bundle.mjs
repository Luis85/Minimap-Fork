// Bündelt das Skript für die Akten der Pull Requests zu einer lesbaren Datei ohne Abhängigkeiten (delivery-system/07). Sie
// liegt beim Skill `claim-pr`, damit ein frischer Klon ohne `npm install` Akten anlegt und ändert;
// tests/unit/scripts/pr-record-bundle.test.ts prüft, dass sie zum Quelltext passt.
import { readFile } from 'node:fs/promises'
import { readableBundle } from '../lib/readable-bundle.mjs'

const ENTRY = 'scripts/package/pr-record-entry.mjs'

/** Der Ort des Bündels. 14 Skills rufen es dort auf. */
export const RECORD_SCRIPT = '.claude/skills/claim-pr/pr-record.mjs'

const ABOUT = `#!/usr/bin/env node
// Erzeugt mit \`npm run pr-record:build\` aus ${ENTRY}. Nicht von Hand ändern. Braucht nur Node.
//`

/** Der Text des Bündels und die Module, aus denen sein Code stammt (Pfade mit `/`). */
export async function bundleRecordScript() {
  // Der Kopfkommentar nennt alle Aufrufe; der Bündler ließe ihn weg.
  const [usage] = /^(?:\/\/.*\n)+/.exec((await readFile(ENTRY, 'utf8')).replaceAll('\r\n', '\n')) ?? ['']
  const { content, modules } = await readableBundle(ENTRY, `${ABOUT}\n${usage.trimEnd()}`)
  // Hinweise an Coverage-Werkzeuge aus `yaml`; im Bündel sagen sie nichts mehr.
  return { code: content.replaceAll(/\/\* istanbul ignore [^*]*\*\/ ?/g, ''), modules }
}
