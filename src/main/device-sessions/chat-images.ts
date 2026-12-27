/**
 * Die Bilder, die der Nutzer in einem Chat mitschickte (remote-control/227). Das Handy nennt Chat, Auftrag und Nummer; welche
 * Nachricht das ist, weiß der Rechner aus dem Verlauf, den Inhalt hebt die Laufzeit des Anbieters auf.
 */
import * as v from 'valibot'
import { remoteImage, type RemoteImage } from '../../shared/remote/images'
import { imageNameOf } from '../../shared/sessions/native-context'
import { inheritedTalks, type KnownTalk, type NativeSessions } from '../sessions'
import type { NativeItem } from './sources'

type Turn = KnownTalk['turns'][number]
type Provided = Pick<NativeSessions, 'providerFor'>

const namesOf = ({ references = [] }: Turn): string[] =>
  references.flatMap((ref) => {
    const name = imageNameOf(ref)
    return name === undefined ? [] : [name]
  })

/** Ob der Rechner die Bilder dieses Auftrags noch zeigen kann. */
export const showsImages = (sessions: Provided, { entry }: KnownTalk, turn: Turn): boolean =>
  namesOf(turn).length > 0 && !!sessions.providerFor(entry.conversation.snapshot.providerId)?.sentImage

export async function chatImage(
  sessions: Provided & Pick<NativeSessions, 'find'>,
  { entry }: NativeItem,
  turn: string,
  index: number
): Promise<RemoteImage | undefined> {
  const known = inheritedTalks((id) => {
    const found = sessions.find(entry.environment, id)
    return 'value' in found ? found.value.entry : undefined
  }, entry)
  const talk = [...known, { entry, turns: entry.conversation.history }].find(({ turns }) =>
    turns.some(({ commandId }) => commandId === turn)
  )
  const wanted = talk?.turns.find(({ commandId }) => commandId === turn)
  if (!talk || !wanted) return undefined
  const names = namesOf(wanted)
  if (index >= names.length) return undefined
  const { snapshot, history } = talk.entry.conversation
  const like = JSON.stringify([wanted.prompt, names])
  const same = history.filter((one) => JSON.stringify([one.prompt, namesOf(one)]) === like)
  const image = await sessions.providerFor(snapshot.providerId)?.sentImage?.({
    sessionId: snapshot.sessionId,
    prompt: wanted.prompt,
    names,
    nth: same.indexOf(wanted),
    same: same.length,
    index
  })
  // Nur die Formate und Größen, die ein Handy schickt; was am Rechner angehängt wurde, kann größer sein.
  const shown = v.safeParse(remoteImage, image && { url: `data:${image.type};base64,${image.data}` })
  return shown.success ? shown.output : undefined
}
