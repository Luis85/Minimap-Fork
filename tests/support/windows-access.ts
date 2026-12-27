/** Die Zugriffsliste einer Datei oder eines Ordners unter Windows, für die Tests privater Dateien (A26). */
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

/** „Jeder“, „Authentifizierte Benutzer“ und „Benutzer“ als Kennungen: Ihre Namen heißen je Sprache anders. */
const EVERYONE = ['S-1-1-0', 'S-1-5-11', 'S-1-5-32-545']

/** Alle Einträge als `<geerbt> <Kennung>` und davon die, die mehr als dem Konto Zugriff geben. */
export async function windowsAccess(path: string): Promise<{ rows: string[]; open: string[] }> {
  const script =
    '(Get-Acl -LiteralPath $env:MINIMAP_TEST_FILE).Access | ForEach-Object { ' +
    '"$($_.IsInherited) $($_.IdentityReference.Translate([Security.Principal.SecurityIdentifier]).Value)" }'
  // Startete PowerShell 7 den Lauf, zeigt PSModulePath auf deren Module; Windows PowerShell findet Get-Acl dann nicht.
  const inherited = Object.entries(process.env).filter(([name]) => name.toLowerCase() !== 'psmodulepath')
  const env = { ...Object.fromEntries(inherited), MINIMAP_TEST_FILE: path }
  const { stdout } = await promisify(execFile)('powershell.exe', ['-NoProfile', '-Command', script], { env })
  const rows = stdout.split(/\r?\n/).filter(Boolean)
  return { rows, open: rows.filter((row) => EVERYONE.some((id) => row.endsWith(` ${id}`))) }
}
