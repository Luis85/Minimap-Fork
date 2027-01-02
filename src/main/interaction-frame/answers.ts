/**
 * Auswahl und Antwort des Nutzers zu einer Frage, ohne Fenster und ohne Gast (remote-control/431): Entwurf lesen und
 * setzen, senden, ablehnen, kommentieren. Wer die Frage zeigt und ob er antworten darf, prüft der Aufrufer vorher: der
 * Rahmen sein Fenster (`frame.ts`), das Handy sein Recht. Geprüft wird hier, was für beide gilt: Fassung, Ablauf und
 * Antwortschema, zuletzt im Controller. Eine Antwort ist nie die Freigabe für ein Werkzeug.
 */
import type { FrameSend, LocalDraft } from '../../shared/interactions/frame'
import { frameSubmission } from '../../shared/interactions/frame-send'
import { selectable, type FrameSelection } from '../../shared/interactions/frame-question'
import type { InteractionId } from '../../shared/interactions/ids'
import type { Interaction } from '../../shared/interactions/interaction'
import { commentSubmission, type FrameComment } from '../../shared/interactions/quick/compose-comment'
import { researchSubmission, type FrameResearch } from '../../shared/interactions/quick/grilling-research'
import { refuse, type Refusal } from '../../shared/interactions/reasons'
import type { StoredController } from '../interaction-mcp'
import { createLocalDrafts } from './local-drafts'

export function createAnswers(controller: Pick<StoredController, 'book' | 'submit' | 'viewOf'>, now: () => number) {
  /** Die lokale Auswahl je Frage; sie geht nie an den Agenten, bis der Nutzer sendet (Q33). */
  const drafts = createLocalDrafts((id) => controller.viewOf(id), now)

  /** Übergibt eine Übermittlung dem Controller; danach steht die Frage in ihrem neuen Stand da. */
  function submit(id: InteractionId, submission: Record<string, unknown>): Interaction | Refusal {
    const sent = controller.submit(id, submission)
    if ('reason' in sent) return sent
    return controller.book().interactions[id] ?? refuse('unavailable')
  }

  return {
    drafts,
    submit,
    /** Setzt die Auswahl einer offenen Frage. `false`: Sie stand schon so. */
    choose(interaction: Interaction, choice: FrameSelection): boolean | Refusal {
      const question = selectable(interaction, choice, now())
      if ('reason' in question) return question
      return drafts.choose(interaction.id, question.question.id, choice, question)
    },
    /** Senden, eigene Antwort oder Ablehnen, mit dem gemerkten Entwurf oder dem, den der Aufrufer mitbringt. */
    send(interaction: Interaction, action: FrameSend, draft: LocalDraft | undefined = drafts.current(interaction)) {
      // Ein Baustein sendet über den Rückweg seines Kurztyps; ein Wert zur erneuten Prüfung sperrt (Ticket 17).
      const raw = frameSubmission(interaction, action, draft)
      return 'submission' in raw ? submit(interaction.id, raw.submission) : raw
    },
    /** Ein Kommentar zu einer Zeile (Ticket 37) oder eine Rückfrage zu einem Schritt der Fragerunde (Ticket 15, mit `stepId`). */
    comment(interaction: Interaction, input: FrameComment | FrameResearch) {
      const raw = 'stepId' in input ? researchSubmission(interaction, input) : commentSubmission(interaction, input)
      return 'submission' in raw ? submit(interaction.id, raw.submission) : raw
    }
  }
}
