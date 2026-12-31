/**
 * Der Entwurf an einen Agenten neben dem Text der Seite (remote-control/534). Meist schreibt der Nutzer beides in denselben
 * Text und wählt erst dann den Empfänger. Einen eigenen Entwurf hat der Agent, wo die Seite ihren Text für sich braucht.
 */
import { provide, shallowRef, type InjectionKey, type Ref, type ShallowRef } from 'vue'
import type { RemoteQueued } from '../../../../shared/remote'
import type { ImageInput } from './use-images'

/** Unter diesem Schlüssel liegt er bei den Entwürfen der Sessions. */
export const agentDraftKey = (project: string, address: string | undefined): string =>
  JSON.stringify(['direct', project, address])

/**
 * Stellt das Feld auf die Seite zurück und legt den Text an den Agenten in dessen Entwurf. `true`: Der Text der Seite
 * gehörte ihm und ist dort jetzt übrig.
 */
export type SetAgentAside = () => boolean
/** Das offene Eingabefeld trägt sich hier ein; ohne eines ist nichts beiseitezulegen. */
export const agentAside: InjectionKey<ShallowRef<SetAgentAside | undefined>> = Symbol('agentAside')

/**
 * Eine zurückgenommene Nachricht steht wieder im Feld des Chats, vor dem, was dort schon steht. Ein Text an einen Agenten
 * geht vorher in dessen Entwurf: Bezüge schalten das Feld um.
 */
export function useRegain(draft: Ref<string>, attached: Pick<ImageInput['mentions'], 'add'>) {
  const aside = shallowRef<SetAgentAside>()
  provide(agentAside, aside)
  return ({ text, mentions = [] }: RemoteQueued['messages'][number]): void => {
    const rest = aside.value?.() ? '' : draft.value
    attached.add(mentions)
    draft.value = [text, rest].filter((part) => part.trim()).join('\n\n')
  }
}
