// npm run factory -- <befehl>; alle Befehle: npm run factory -- hilfe
// Prüft, was der Skill factory sonst nur als Satz verlangt (docs/howto/factory-befehle.md): `liefern` einen Branch vor der
// Übergabe, `schnitt` einen Commit vor der Freigabe. Beide pushen, mergen und schreiben nichts. Exit 0 bestanden, 1 nicht
// bestanden oder nicht vollständig geprüft, 2 falscher Aufruf.
import { join } from 'node:path'
import { runBundled } from '../lib/bundled-command.mjs'

await runBundled(join(import.meta.dirname, 'befehle.ts'), 'factory')
