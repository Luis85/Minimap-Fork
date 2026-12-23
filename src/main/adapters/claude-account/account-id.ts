import { createHash } from 'node:crypto'
import type { ClaudeIdentity } from '../../../shared/claude/login'

/** Die gehashte Kontokennung: Kontowechsel erkennen, ohne die Adresse zu speichern (Verlauf und `accounts.json`). */
export const claudeAccountId = ({ orgId, email }: ClaudeIdentity): string =>
  createHash('sha256')
    .update(JSON.stringify([orgId, email.toLowerCase()]))
    .digest('hex')
