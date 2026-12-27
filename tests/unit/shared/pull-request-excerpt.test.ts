/** Das Zitat in der Notiz eines Pull Requests nennt beide Namen seiner Datei (agenten-zugriff/73). */
import { expect, it } from 'vitest'
import { excerptAt, quotedLines } from '@src/shared/pull-request-excerpt'

const moved =
  'diff --git a/.env b/config/app.txt\nsimilarity index 60%\nrename from .env\nrename to config/app.txt\n' +
  '--- a/.env\n+++ b/config/app.txt\n@@ -1 +1 @@\n-TOKEN=ALT\n+TOKEN=x\n'
const added = 'diff --git a/neu.ts b/neu.ts\nnew file mode 100644\n--- /dev/null\n+++ b/neu.ts\n@@ -0,0 +1 @@\n+eins\n'
const quote = (diff: string, text: string) => excerptAt(diff, diff.indexOf(text), diff.indexOf(text) + text.length)

it('schreibt nach einer Umbenennung auch den alten Namen darüber und liest beide', () => {
  const excerpt = quote(added + moved, '-TOKEN=ALT')
  expect(excerpt).toBe('--- a/.env\n+++ b/config/app.txt · 14\n-TOKEN=ALT')
  expect(quotedLines(excerpt)).toEqual({ path: 'config/app.txt', former: '.env', rows: ['-TOKEN=ALT'] })
})

it('sagt bei einer neuen Datei, dass es keinen alten Namen gibt', () => {
  expect(quotedLines(quote(added, '+eins'))).toEqual({ path: 'neu.ts', former: null, rows: ['+eins'] })
})

it('hält eine Zeile des Inhalts nicht für den Namen der Datei', () => {
  const diff = moved + '@@ -9 +9 @@\n+++ b/offen.ts\n-TOKEN=ZWEI\n'
  expect(quotedLines(quote(diff, '-TOKEN=ZWEI'))).toMatchObject({ path: 'config/app.txt', former: '.env' })
})

it('nennt die Datei auch, wenn die Auswahl mit der ersten Zeile `@@` beginnt', () => {
  expect(quotedLines(quote(added + moved, '@@ -1 +1 @@\n-TOKEN=ALT'))).toMatchObject({
    path: 'config/app.txt',
    former: '.env'
  })
})

it('nennt keine Datei, wenn die Auswahl mitten in einem Dateinamen mit `@@` beginnt', () => {
  const diff = 'diff --git a/x@@ y b/x@@ y\n--- a/x@@ y\n+++ b/x@@ y\n@@ -1 +1 @@\n-a\n+b\n'
  const start = diff.indexOf('@@ y', diff.indexOf('+++ '))
  expect(quotedLines(excerptAt(diff, start, start + 4))).toBeUndefined()
})

it('nennt keine Datei, wenn die Auswahl im Kopf beginnt oder der Diff eine Liste von GitHub ist', () => {
  expect(quotedLines(quote(added + moved, 'rename from'))).toBeUndefined()
  expect(quote('a.ts\n@@ -0,0 +1 @@\n+neu', '+neu')).toBe(' · 3\n+neu')
})

it('kennt bei einem älteren Zitat den alten Namen nicht', () => {
  expect(quotedLines('+++ b/a.ts · 5\n+neu')).toEqual({ path: 'a.ts', former: undefined, rows: ['+neu'] })
})
