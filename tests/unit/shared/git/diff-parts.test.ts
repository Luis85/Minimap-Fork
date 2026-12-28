/** Ein Diff mit mehreren Dateien, ohne den Inhalt derer mit Zugangsdaten (agenten-zugriff/73). */
import { expect, it } from 'vitest'
import { CREDENTIAL_FILES } from '@src/shared/credential-files'
import { credentialList } from '@src/shared/credential-list'
import { withoutCredentials } from '@src/shared/git/diff-parts'

const isListed = credentialList(CREDENTIAL_FILES).isListed
const part = (path: string, row: string) =>
  `diff --git a/${path} b/${path}\nindex 1..2 100644\n--- a/${path}\n+++ b/${path}\n@@ -1 +1 @@\n${row}\n`

it('lässt nur den Inhalt der gesperrten Datei weg und behält ihren Kopf', () => {
  const said = withoutCredentials(part('.env', '+TOKEN=GEHEIM') + part('a.ts', '+offen'), isListed)
  expect(said).toBe('diff --git a/.env b/.env\nindex 1..2 100644\n--- a/.env\n+++ b/.env\n' + part('a.ts', '+offen'))
})

it('erkennt auch den alten Namen und einen Namen in Anführungszeichen', () => {
  const moved = 'diff --git a/.env b/b.txt\nrename from .env\nrename to b.txt\n@@ -1 +1 @@\n-GEHEIM\n'
  const quoted = 'diff --git "a/\\303\\274/ca.pem" "b/\\303\\274/ca.pem"\n--- /dev/null\n+++ "b/\\303\\274/ca.pem"\n@@ -0,0 +1 @@\n+GEHEIM\n' // prettier-ignore
  expect(withoutCredentials(moved + quoted, isListed)).not.toContain('GEHEIM')
})
