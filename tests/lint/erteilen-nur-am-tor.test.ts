// Zugriff erteilen und Client-Tokens anlegen oder widerrufen löst nur der Mensch aus, als Operation am Tor
// (agenten-zugriff/44). Eine Route des Fensters oder eine Erweiterung (`src/main/ipc/`) hält darum nur den Teil des
// Registers und der Client-Tokens, der liest oder nimmt: Sie nennt deren Typen allein in `Pick<…>` und dort keinen Namen,
// der gibt. Auch den Schlüssel der Einstellung (`agentApiAccess`) nennt dort niemand.
//
// Grenzen: Die Regel liest Text. Ein eigener Typ mit derselben Methode, eine Funktion, die der Zusammenbau hineinreicht,
// und der Import des Moduls unter anderem Namen bleiben unerkannt.
import { expect, it } from 'vitest'
import { sources } from './quellen'

const HOLDERS = 'AccessRegister|GrantingRegister|WindowAccessService|ManagedClientTokens|ClientTokens'
const GIVES = /'(?:grant|preGrant|create|revoke)'/
/** Was der Mensch widerruft, ist bei Tokens eine Operation; eine Stufe beenden darf die Route selbst. */
const TAKES_LEVEL = /'(?:grant|preGrant)'/

/** Die verbotenen Stellen in `text`; Kommentare und Importe zählen nicht. */
function givesAccess(text: string): string[] {
  const code = text
    .replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')
    .replace(/import\s+(?:type\s+)?\{[^}]*\}\s+from\s+'[^']*'/g, '')
  const picks = [...code.matchAll(new RegExp(`Pick<\\s*(${HOLDERS})\\s*,([^>]*)>`, 'g'))]
  const giving = picks.filter(([, holder = '', names = '']) =>
    (holder.endsWith('ClientTokens') ? GIVES : TAKES_LEVEL).test(names)
  )
  const whole = [...code.replace(/Pick<[^>]*>/g, '').matchAll(new RegExp(`\\b(?:${HOLDERS})\\b`, 'g'))]
  const others = [...code.matchAll(/\b(?:agentApiAccess|createClientTokens|createAccessRegister)\b/g)]
  return [...giving, ...whole, ...others].map(([found]) => found)
}

it('keine Route und keine Erweiterung erteilt Zugriff oder legt ein Token an, außer über das Tor', () => {
  const routes = sources.filter(({ file }) => file.startsWith('src/main/ipc/'))
  expect(routes.map(({ file }) => file)).toContain('src/main/ipc/routes/agent-access.ts')
  expect(routes.flatMap(({ file, text }) => givesAccess(text).map((found) => `${file}: ${found}`))).toEqual([])
})

it('die Regel findet die früheren Wege und lässt Lesen und Beenden durch', () => {
  for (const text of [
    "register: Pick<GrantingRegister, 'decline' | 'preGrant'>",
    'window: WindowAccessService',
    "type Parts = Pick<ManagedClientTokens, 'create' | 'list'>",
    "type Parts = Pick<ManagedClientTokens, 'revoke'>",
    "change.key === 'agentApiAccess'",
    'const tokens = createClientTokens({ file })'
  ])
    expect(givesAccess(text), text).toHaveLength(1)
  for (const text of [
    "register: Pick<GrantingRegister, 'decline' | 'revoke' | 'revokeAllIn'>",
    "Pick<ManagedClientTokens, 'list'>",
    "import type { GrantingRegister, WindowAccessService } from '../../agent-api'",
    '/** `agentApiAccess` nimmt der Vertrag nicht an. */'
  ])
    expect(givesAccess(text), text).toEqual([])
})
