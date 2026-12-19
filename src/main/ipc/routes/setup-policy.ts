/**
 * Ob die Einrichtung eines Ordners laufen darf (aus `all.ts` gezogen, ollama-integration/09): beide Ordner vertraut
 * und, mit Anbieter, ein registrierter nativer Anbieter, den die Regeln für die Vorschau zulassen.
 */
import type { ProviderPolicy, ProviderRegistry } from '../../providers'

export function setupPolicy(parts: { providers: Pick<ProviderRegistry, 'resolve'>; policy: ProviderPolicy }) {
  const trusted = (root: string, folder: string) => parts.policy.setup(root) && parts.policy.setup(folder)
  const registered = (id: string) => !!parts.providers.resolve(id)?.native
  return (root: string, folder: string, instanceId?: string) => {
    if (!trusted(root, folder)) return false
    if (instanceId === undefined) return true
    if (!registered(instanceId)) return false
    return parts.policy.allows(root, { instanceId, kind: 'native', preview: true }, folder)
  }
}
