/** Der Zugang aus `claude auth status --json` (mehrere-konten/04), Formen gemessen mit Claude Code 2.1.357. */
import { expect, it } from 'vitest'
import { claudeLogin } from '@src/shared/claude/login'

const signedIn = { loggedIn: true, authMethod: 'claude.ai', apiProvider: 'firstParty' }
const identity = { email: 'a@example.invalid', orgId: 'org' }

it.each([
  ['abgemeldet', { loggedIn: false, authMethod: 'none', apiProvider: 'firstParty' }, 1, 'signed-out'],
  ['ANTHROPIC_API_KEY', { ...signedIn, authMethod: 'api_key', apiKeySource: 'ANTHROPIC_API_KEY' }, 0, 'other-access'],
  ['apiKeyHelper', { ...signedIn, authMethod: 'api_key_helper', apiKeySource: 'apiKeyHelper' }, 0, 'other-access'],
  ['CLAUDE_CODE_OAUTH_TOKEN', { ...signedIn, authMethod: 'oauth_token' }, 0, 'other-access'],
  ['Bedrock', { loggedIn: true, authMethod: 'third_party', apiProvider: 'bedrock' }, 0, 'other-access'],
  ['ohne Anmeldeart', { loggedIn: true }, 0, 'unconfirmed'],
  ['Fehlercode', signedIn, 1, 'unconfirmed'],
  ['kein JSON', undefined, 0, 'invalid']
])('%s', (_name, data, exitCode, state) => {
  expect(claudeLogin(data, exitCode)).toEqual({ state })
})

it('nennt das Konto, wenn die CLI es nennt', () => {
  expect(claudeLogin({ ...signedIn, ...identity }, 0)).toEqual({ state: 'signed-in', identity })
  expect(claudeLogin({ ...signedIn, email: null, orgId: null }, 0)).toEqual({ state: 'signed-in' })
})
