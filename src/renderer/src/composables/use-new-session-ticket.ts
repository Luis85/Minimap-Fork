import { computed, ref } from 'vue'
import type { Feature } from '../../../shared/workflow/model'
import type { DialogPreset, SessionLink } from '../sessions/dialog-preset'
import { NO_WORKTREE } from '../sessions/worktree-choice'
import { anyLinkable } from '../workflow/link-ticket'
import { useMessages } from './use-i18n'

/**
 * Ticket und Verknüpfung im Dialog „Neue Session“ (technik/249): Mit Ticket-Vorgabe steht die
 * Phase unter dem Titel, und das Ticket kann beim Start in die Zielspalte wechseln. Ohne sie lässt
 * sich die Session mit einem Ticket oder Feature verknüpfen (sessions/60), solange eins offen ist.
 */
export function useNewSessionTicket(
  preset: DialogPreset | undefined,
  inputs: { features: () => readonly Pick<Feature, 'sunset'>[]; worktreeChoice: () => string }
) {
  const t = useMessages()
  const ticket = preset?.ticket
  /** Das Ticket wechselt beim Start in die Zielspalte. */
  const moveTicket = ref(ticket?.defaultMove ?? false)
  /** „Verknüpfen mit“ ohne Ticket-Vorgabe (sessions/60); aus dem Board eines Features steht es schon da. */
  const link = ref<SessionLink | undefined>(ticket ? undefined : preset?.link)
  const linkField = computed(() => !ticket && anyLinkable(inputs.features()))
  const subtitle = computed(() =>
    ticket?.phase ? t.value.workflow.start.subtitle(ticket.phase.action, ticket.label) : undefined
  )
  /** Direkt in einer Shell geht nur ohne Ticket, Worktree und Verknüpfung. */
  const directLink = computed(() => !!(ticket || inputs.worktreeChoice() !== NO_WORKTREE || link.value))
  return { ticket, moveTicket, link, linkField, moveTitle: ticket?.moveTo?.title, subtitle, directLink }
}
