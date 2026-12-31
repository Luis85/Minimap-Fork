/**
 * Der eine Weg, einen nativen Auftrag zu starten: mit dem Grundkontext aus den Arbeitsständen und einer letzten Prüfung
 * unmittelbar vor der Übergabe an den Anbieter. Das Fenster und das Handy (remote-control/10) nehmen beide ihn.
 */
import type { NativeDraft } from '../../shared/contract/native'
import { referenceOverflow } from '../../shared/sessions/native-context'
import type { PromptTextOf } from '../../shared/prompts/text-of'
import type { WokenBy } from '../../shared/sessions/woken-by'
import { withoutContext, type ContextGate } from '../work-contexts'
import { commandDigest } from './native-command-receipts'
import type { NativeConversation as Item } from './native-conversation'

/** Der Blick des eigenen Fensters für den Turn (agenten-zugriff/11), wie `item.start` ihn nimmt. */
type GlanceSource = NonNullable<Parameters<Item['start']>[5]>
type StartReply = Awaited<ReturnType<Item['start']>>

interface NativeStartOptions {
  by?: string
  /** Ein Folgeauftrag vom Gerät übernimmt das Profil ohne selbst eines zu wählen. */
  profileSource?: 'device' | 'preserve'
  onHandover?: () => void
  checkReferences?: () => Promise<boolean>
  /** Der Grundkontext der Arbeitsstände; ohne geht der Auftrag, wie er ist. */
  gate?: ContextGate | undefined
  /** Ob der Auftrag noch gelten soll, zuletzt unmittelbar vor der Übergabe gefragt. */
  current: () => boolean
  permission?: (() => boolean) | undefined
  /** Der Blick des eigenen Fensters für einen Verweis „Bild“ im vorbereiteten Auftrag (agenten-zugriff/11). */
  glanceOf?: ((draft: NativeDraft) => GlanceSource | undefined) | undefined
  /**
   * Ob ein Mensch dahintersteht; nur er teilt den Ordner mit anderen Schreibern (ADR 0024). Das gilt auch für eine Nachricht,
   * die er schrieb und die erst nach dem Lauf davor abgeht (remote-control/330).
   */
  attended?: boolean
  /** Die Texte des Katalogs: Die erste Nachricht eines Chats im Gesprächsbaum sagt dem Agenten, was dieses Gespräch ist. */
  promptText?: PromptTextOf | undefined
  /** Minimap weckt den Chat (remote-control/233): Das merkt sich der Auftrag. */
  woken?: WokenBy[] | undefined
}

export function startNative(item: Item, input: NativeDraft, options: NativeStartOptions) {
  return item.prepareStart(input.commandId, () => prepareAndStart(item, input, options))
}

async function prepareAndStart(
  item: Item,
  input: NativeDraft,
  {
    gate,
    current,
    permission,
    glanceOf,
    attended = true,
    by = 'interactive',
    profileSource,
    onHandover,
    checkReferences,
    promptText,
    woken
  }: NativeStartOptions
) {
  // Der Grundkontext (M15, Ticket 58) entsteht im selben Schritt wie der Auftrag und wird dort geprüft.
  const inputDigest = commandDigest(input)
  const prepared = gate ? await gate.prepare(item, input) : withoutContext(input)
  if ('reason' in prepared) return prepared
  const draft = frameDraft(item, prepared, promptText, woken)
  let locked = false
  const alive = async () => {
    if (!current() || (checkReferences && !(await checkReferences()))) return false
    locked = !(await prepared.allowed())
    return !locked
  }
  // Wirft der Start, bleibt offen, ob der Auftrag hinausging: ungewiss, nie erneut (D22).
  let reply: StartReply = { reason: 'unclear' }
  // Ein Speicherfehler vor `provider.start` ist eine Ablehnung, danach ungewiss (D22).
  let handedOver = false
  try {
    // Die Vormerkung überlebt einen unvollständigen Verlauf. Ohne den zugehörigen
    // Auftrag ist die Antwort ungewiss. Neue Quellen bleiben für den nächsten Auftrag.
    if (missingRepeatedCommand(item, input, prepared.repeated)) {
      reply = { reason: 'wrong-request' }
      return { reason: 'unclear' } as const
    }
    // Erst jetzt sind alle Quellen und Anhänge gezählt. Die Abrechnung im finally
    // gibt bei einer Ablehnung auch die Vormerkungen der vorherigen Schritte frei.
    const refused = referenceOverflow(draft.references.length)
    if (refused) {
      reply = refused
      return refused
    }
    const handover = () => {
      handedOver = true
      onHandover?.()
    }
    reply = await item.start(
      { ...draft, inputDigest },
      alive,
      attended,
      permission,
      handover,
      glanceOf?.(prepared.draft),
      by,
      profileSource
    )
    if (deniedByContext(locked, reply)) reply = { reason: 'wrong-request' }
    // Die alte Antwort bleibt für eine unveränderte Anfrage gültig. Neu vorgemerkte
    // Quellen gibt die Abrechnung zurück. Ein neu angeforderter Grundkontext
    // ändert dagegen schon die Anfrage, also darf sie keinen alten Erfolg melden.
    if (isPreviousReply(handedOver, reply)) {
      const previous = reply
      reply = { reason: 'wrong-request' }
      if (!prepared.addedBase) return previous
    }
    return reply
  } finally {
    await prepared.settle(reply, handedOver)
  }
}

function frameDraft(
  item: Item,
  prepared: { draft: NativeDraft; textOnly?: boolean },
  promptText?: PromptTextOf,
  woken?: WokenBy[]
) {
  const { branch, idea, conversation } = item.entry
  const opens = branch && !idea && conversation.history.length === 0
  return {
    ...prepared.draft,
    ...(prepared.textOnly && { contextOmitted: true as const }),
    ...(opens && { frame: promptText?.('main.frame') }),
    ...(woken && { woken })
  }
}

function missingRepeatedCommand(item: Item, input: NativeDraft, repeated: boolean | undefined) {
  return repeated && !item.entry.conversation.history.some((turn) => turn.commandId === input.commandId)
}

// Sperrt erst der Arbeitsstand unmittelbar vor der Übergabe, ist das keine Frage des Rechteprofils.
function deniedByContext(locked: boolean, reply: StartReply) {
  return locked && 'reason' in reply && reply.reason === 'permission-required'
}

function isPreviousReply(handedOver: boolean, reply: StartReply) {
  return !handedOver && ('value' in reply || reply.reason === 'unclear')
}
