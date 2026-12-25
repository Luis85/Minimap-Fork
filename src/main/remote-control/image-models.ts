/** Ob das Modell eines Chats Bilder liest (remote-control/51). Das Handy liest einen Chat oft, die Anbieter antworten langsam. */
import { shortMemory } from '../../shared/util/short-memory'
import type { NativeAgentProvider } from '../ports/native-agent-provider'
import type { RemoteSources } from './sources'

/** So lange gilt, was ein Anbieter über seine Modelle sagte. */
const FRESH_MS = 60_000

export type ReadsImages = (provider: NativeAgentProvider | undefined, model: string) => Promise<boolean>

export function imageModels(clock: RemoteSources['clock']): ReadsImages {
  const known = shortMemory<string[]>(({ length }) => (length ? FRESH_MS : 0), clock.now)
  async function read(provider: NativeAgentProvider): Promise<string[]> {
    const reply = await provider.capabilities()
    if ('reason' in reply || reply.value.features.attachments !== 'confirmed') return []
    return reply.value.models.filter(({ images }) => images).map(({ id }) => id)
  }
  return async (provider, model) =>
    !!provider && (await known(provider.id, () => read(provider)).catch((): string[] => [])).includes(model)
}
