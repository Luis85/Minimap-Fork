/**
 * Die Fähigkeiten im Hauptprozess (erweiterungen/26): Erweiterungen melden ihre Umsetzung an, wenn sie starten
 * (`switchMainPlugins`, beim ersten Gebrauch über einen Stellvertreter, `./core-activation.ts`); der Kern fragt nur
 * `get(name)` und kennt keinen Anbieter. Regel und Schnittstelle stehen im Katalog (`src/shared/capabilities/`).
 *
 * Bei „ein Anbieter“ gilt der erste in der Folge der Liste (`order`), nicht der zuerst angemeldete: Aus und wieder an
 * ändert so nichts an der Wahl (`chooseProviders`, dieselbe Rechnung wie im Fenster). Abmelden nimmt einen Anbieter
 * ohne Neustart heraus (Q11).
 */
import { chooseProviders } from '../../../shared/capabilities/choose'
import { capabilityRules, type ImplOf, type MainCapabilityName } from '../../../shared/capabilities'
import type { Disposable } from '../../ports/disposable'

interface Offer {
  readonly id: string
  readonly name: string
  readonly impl: object
}

export function createCapabilities(
  order: () => readonly string[],
  rules: Readonly<Record<string, 'one' | 'many'>> = capabilityRules
) {
  const offers = new Set<Offer>()
  /** Die Anbieter, die nach der Regel gelten, in der Folge der Liste; angemeldete außerhalb der Liste dahinter. */
  function providersOf(name: string): readonly object[] {
    const known = order()
    const ids = [...known, ...[...offers].map(({ id }) => id).filter((id) => !known.includes(id))]
    const plugins = ids.map((id) => ({
      id,
      capabilities: [...offers].filter((one) => one.id === id).map((one) => one.name)
    }))
    const running = new Set([...offers].map(({ id }) => id))
    const chosen = chooseProviders(plugins, running, rules).providers.get(name) ?? []
    return chosen.flatMap((id) => [...offers].find((one) => one.id === id && one.name === name)?.impl ?? [])
  }
  return {
    /** Meldet die Umsetzung von `id` an; das `Disposable` nimmt sie heraus. */
    add<N extends MainCapabilityName>(id: string, name: N, impl: ImplOf<N, 'main'>): Disposable {
      const offer: Offer = { id, name, impl }
      offers.add(offer)
      return { dispose: () => void offers.delete(offer) }
    },
    /** Regel „ein Anbieter“: der, der gilt; ohne Anbieter `undefined`. */
    get: <N extends MainCapabilityName>(name: N): ImplOf<N, 'main'> | undefined =>
      providersOf(name)[0] as ImplOf<N, 'main'> | undefined,
    /** Regel „viele“: alle, in der Folge der Liste. */
    all: <N extends MainCapabilityName>(name: N): readonly ImplOf<N, 'main'>[] =>
      providersOf(name) as readonly ImplOf<N, 'main'>[]
  }
}

export type Capabilities = ReturnType<typeof createCapabilities>
