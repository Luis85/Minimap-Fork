/**
 * Instanzen und ihr Anbieter (mehrere-konten/04, ADR 0037): Das erste Konto heißt wie sein Anbieter (`claude`, D3),
 * jedes weitere `claude:<uuid>`. Was am Anbieter hängt (Name, Zeichen, Dateien, Regeln), fragt hier; nur wer genau das
 * erste Konto meint, vergleicht mit `targets.background.instanceId`.
 */
import { targets } from '../provider-settings'

const CLAUDE: string = targets.background.instanceId
const FURTHER = `${CLAUDE}:`

/** Ob die Instanz ein weiteres Konto ist, also nicht das erste und kein anderer Anbieter. */
export const isFurtherAccount = (id: string): boolean => id.startsWith(FURTHER)

/** Der Anbieter einer Instanz: für jedes Konto von Claude `claude`, sonst die Kennung selbst. */
export const providerOfInstance = (id: string): string => (isFurtherAccount(id) ? CLAUDE : id)

/** Ob die Instanz ein Konto von Claude ist, das erste oder ein weiteres. */
export const isClaudeInstance = (id: string | undefined): boolean =>
  id !== undefined && providerOfInstance(id) === CLAUDE
