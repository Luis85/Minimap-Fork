/**
 * Der Entwurf an einen Agenten neben dem Text der Seite (remote-control/534). Meist schreibt der Nutzer beides in denselben
 * Text und wählt erst dann den Empfänger. Einen eigenen Entwurf hat der Agent, wo die Seite ihren Text für sich braucht,
 * und in einem Chat, dessen Feld eine zurückgenommene Nachricht bekam.
 */
import { inject, provide, ref, shallowRef, type InjectionKey, type Ref, type ShallowRef } from 'vue'
import type { RemoteQueued } from '../../../../shared/remote'
import type { ImageInput } from './use-images'

/** Der offene Chat, in dessen Feld ein Agent als Empfänger gewählt sein kann. */
interface AgentPlace {
  chat: string
  /** Eine Nachricht an den Agenten ist unterwegs; solange bleibt das Feld, wie es ist, sonst ginge sie doppelt ab. */
  sending: Ref<boolean>
  /**
   * Stellt das Feld auf den Chat zurück und legt den Text an den Agenten in dessen Entwurf; das offene Feld trägt es ein.
   * `true`: Der Text der Seite gehörte dem Agenten und ist dort jetzt übrig.
   */
  aside: ShallowRef<(() => boolean) | undefined>
}
const agentPlace: InjectionKey<AgentPlace> = Symbol('agentPlace')

export function provideAgentPlace(chat: string): AgentPlace {
  const place: AgentPlace = { chat, sending: ref(false), aside: shallowRef() }
  provide(agentPlace, place)
  return place
}
/** Fehlt, wo das Feld zu keinem offenen Chat gehört. */
export const useAgentPlace = (): AgentPlace | undefined => inject(agentPlace, undefined)

/** Unter diesem Schlüssel liegt er bei den Entwürfen der Sessions; ein Chat zeigt nie den eines anderen. */
export const agentDraftKey = (project: string, address: string | undefined, chat: string | undefined): string =>
  JSON.stringify(['direct', project, address, ...(chat === undefined ? [] : [chat])])

/**
 * Eine zurückgenommene Nachricht steht wieder im Feld des Chats, vor dem, was dort schon steht. Ein Text an einen Agenten
 * geht vorher in dessen Entwurf: Bezüge schalten das Feld um.
 */
export function useRegain(draft: Ref<string>, attached: Pick<ImageInput['mentions'], 'add'>) {
  const place = useAgentPlace()
  return ({ text, mentions = [] }: RemoteQueued['messages'][number]): void => {
    const rest = place?.aside.value?.() ? '' : draft.value
    attached.add(mentions)
    draft.value = [text, rest].filter((part) => part.trim()).join('\n\n')
  }
}
