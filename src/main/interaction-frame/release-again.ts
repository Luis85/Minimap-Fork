/**
 * „Noch einmal freigeben“ im App-Rahmen (workflow-board/94, E322): Wartet ein Workflow-Lauf auf eine neue Antwort zu einer
 * beantworteten Frage, trägt sie `releaseAgain`, und der Mensch schickt dieselbe Antwort als Korrektur. Wie eine Aktion nur aus
 * dem Fenster und für die Fassung, die es zeigt.
 */
import type { FrameItem } from '../../shared/interactions/frame'
import type { InteractionId } from '../../shared/interactions/ids'
import type { Interaction } from '../../shared/interactions/interaction'
import type { Refusal } from '../../shared/interactions/reasons'
import { answerToRepeat, releaseAgainSubmission, type ReleaseAgain } from '../../shared/interactions/release-again'
import type { AwaitedAnswers } from './awaited-answers'

interface Parts {
  /** Worauf Läufe warten; ohne bietet der Rahmen keine zweite Freigabe an. */
  awaited?: Pick<AwaitedAnswers, 'of' | 'onChange'>
  now(): number
  changed(environmentId: string): void
}

/** Was der Rahmen selbst weiß: ob dieses Fenster die Frage zeigt, und wie er eine Übermittlung abgibt. */
interface Frame<Owner, Reason> {
  claimBlock(owner: Owner, id: InteractionId): void
  shownTo(owner: Owner, id: InteractionId, version: number): Interaction | Refusal
  submitted(owner: Owner, id: InteractionId, submission: Record<string, unknown>): FrameItem | Reason
}

export function createReleaseAgain({ awaited, now, changed }: Parts) {
  const awaitedOf = ({ owner }: Interaction) => awaited?.of(owner.environmentId) ?? []
  const following = awaited?.onChange(changed)
  return {
    /** Die geltende Antwort, wenn ein Lauf auf eine neue wartet. */
    partOf(interaction: Interaction): Pick<FrameItem, 'releaseAgain'> {
      const answer = answerToRepeat(interaction, awaitedOf(interaction), now())
      return answer ? { releaseAgain: answer.eventId } : {}
    },
    routes: <Owner, Reason>({ claimBlock, shownTo, submitted }: Frame<Owner, Reason>) => ({
      releaseAgain(owner: Owner, id: InteractionId, input: ReleaseAgain): FrameItem | Refusal | Reason {
        claimBlock(owner, id)
        const interaction = shownTo(owner, id, input.version)
        if ('reason' in interaction) return interaction
        const raw = releaseAgainSubmission(interaction, input, awaitedOf(interaction), now())
        return 'submission' in raw ? submitted(owner, id, raw.submission) : raw
      }
    }),
    dispose: () => following?.dispose()
  }
}
