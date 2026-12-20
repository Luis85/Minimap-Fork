/**
 * Der Katalog der Fähigkeiten des Kerns (erweiterungen/26): je Name seine Erklärung. Name und Eintrag passen per Typ
 * zusammen; ein Name ohne Eintrag oder ein Eintrag ohne Namen übersetzt nicht.
 *
 * Neben Beiträgen (viele, addiert, `src/main/ipc/plugins/contributions.ts` und die Behälter des Rahmens) sind
 * Fähigkeiten der zweite Weg, auf dem der Kern einen Dienst einer Erweiterung nutzt: Der Kern legt Name,
 * Schnittstelle und Regel fest und kennt keinen Anbieter. Eine Erweiterung nennt die Fähigkeit in ihren Daten
 * (`capabilities: ['<name>']`) und gibt die Umsetzung in ihrem Teil (`capabilities: { '<name>': … }`).
 */
import { agentDirectory } from './agent-directory'
import type { CapabilitySpec, SideImpl } from './define'
import { messageDelivery } from './message-delivery'
import type { CapabilityName } from './names'
import { reviewThreads } from './review-threads'
import { worktreeView } from './worktree-view'

export const capabilities = {
  'message-delivery': messageDelivery,
  'agent-directory': agentDirectory,
  'worktree-view': worktreeView,
  'review-threads': reviewThreads
} as const satisfies { readonly [N in CapabilityName]: CapabilitySpec<N> }

type Catalog = typeof capabilities

/** Die Seite einer Fähigkeit: Haupt oder Renderer. */
export type CapabilitySideName = 'main' | 'renderer'

/** Die Namen der Fähigkeiten mit einer Seite `W`. */
type CapabilityOn<W extends CapabilitySideName> = {
  [N in CapabilityName]: Catalog[N] extends { readonly [K in W]: object } ? N : never
}[CapabilityName]

export type MainCapabilityName = CapabilityOn<'main'>
export type RendererCapabilityName = CapabilityOn<'renderer'>

/** Was ein Anbieter für Fähigkeit `N` auf Seite `W` gibt. */
export type ImplOf<N extends CapabilityName, W extends CapabilitySideName> = Catalog[N] extends {
  readonly [K in W]: infer S
}
  ? SideImpl<S>
  : never

/** Je Name seine Regel, für die Wahl der Anbieter (`./choose.ts`). */
export const capabilityRules: Readonly<Record<string, 'one' | 'many'>> = Object.fromEntries(
  Object.values(capabilities).map((spec) => [spec.name, spec.rule])
)
