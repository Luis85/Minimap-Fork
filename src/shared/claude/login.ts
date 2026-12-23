/**
 * Was `claude auth status --json` über den Zugang sagt (mehrere-konten/04, Q11), rein. Gemessen mit Claude Code 2.1.357:
 * `authMethod` ist `claude.ai` nur, wenn die Umgebung das Konto auch benutzt; mit `ANTHROPIC_API_KEY`, `apiKeyHelper`,
 * `ANTHROPIC_AUTH_TOKEN` oder `CLAUDE_CODE_OAUTH_TOKEN` steht dort `api_key`, `api_key_helper` oder `oauth_token`,
 * auch neben einer bestehenden Anmeldung. `email` und `orgId` können `null` sein.
 */
import * as v from 'valibot'

const shape = v.object({
  loggedIn: v.boolean(),
  authMethod: v.optional(v.string()),
  apiProvider: v.optional(v.string())
})
const identity = v.object({
  email: v.pipe(v.string(), v.trim(), v.email()),
  orgId: v.pipe(v.string(), v.trim(), v.nonEmpty())
})
export type ClaudeIdentity = v.InferOutput<typeof identity>

/**
 * `unconfirmed`: angemeldet, aber ohne Anmeldeart (ältere CLI) oder mit einem Fehlercode; `other-access`: nicht die
 * Anmeldung des Kontos. `identity` fehlt, wenn die CLI das Konto nicht nennt.
 */
export type ClaudeLogin =
  | { state: 'invalid' | 'signed-out' | 'unconfirmed' | 'other-access' }
  | { state: 'signed-in'; identity?: ClaudeIdentity }

export function claudeLogin(data: unknown, exitCode: number): ClaudeLogin {
  const read = v.safeParse(shape, data)
  if (!read.success) return { state: 'invalid' }
  const { loggedIn, authMethod, apiProvider } = read.output
  if (!loggedIn) return { state: 'signed-out' }
  // Ältere CLIs melden keinen `apiProvider`.
  if ((authMethod && authMethod !== 'claude.ai') || (apiProvider && apiProvider !== 'firstParty'))
    return { state: 'other-access' }
  if (!authMethod || exitCode !== 0) return { state: 'unconfirmed' }
  const known = v.safeParse(identity, data)
  return { state: 'signed-in', ...(known.success && { identity: known.output }) }
}
