/**
 * Die Reservierung eines Tickets im Hauptprozess (workflows/28), eine Instanz für Autopilot und Workflow-Auslöser;
 * die beiden kennen einander nicht. Sie gilt nur für den Start selbst. Danach belegt der Lauf das Ticket mit dem,
 * was ohnehin gespeichert ist: der Workflow-Lauf mit dem Laufjournal, der Lauf des Autopiloten mit seinem Verlauf
 * und seiner Session. So endet der Anspruch mit dem Lauf, gilt über einen Neustart hinaus und bleibt nie liegen.
 */
import type { AbsolutePath } from '../../shared/brands'
import { folderKey, type PathPlatform } from '../../shared/path-containment'
import { relativePath } from '../../shared/workflow/paths'
import type { Autopilot } from '../autopilot'
import type { Disposable } from '../ports/disposable'
import type { TicketClaims, TicketHeld } from '../ports/ticket-claims'
import type { WorkflowProfile } from '../ports/workflow-profile'
import { ticketInJournal } from '../workflows'

export function createTicketClaims(workflows: WorkflowProfile, platform: PathPlatform): TicketClaims {
  const starting = new Set<string>()
  return {
    claim(environment, ticket) {
      const key = folderKey(`${environment}/${relativePath(ticket) ?? ticket}`, platform)
      if (starting.has(key) || ticketInJournal(workflows, environment, ticket, platform)) return { reason: 'held' }
      starting.add(key)
      let own = true
      return {
        // Ein zweites `dispose` darf die Reservierung des Nächsten nicht lösen.
        dispose() {
          if (own) starting.delete(key)
          own = false
        }
      }
    }
  }
}

/**
 * Der Anspruch eines Workflow-Auslösers: erst reservieren, dann fragen, ob der Autopilot oder eine lebende Session
 * das Ticket hält (`ticketHeld`). In dieser Reihenfolge kann währenddessen kein Autopilot-Start beginnen.
 */
export function workflowTicketClaim(claims: TicketClaims, autopilot: Pick<Autopilot, 'ticketHeld'>) {
  return async (environment: AbsolutePath, ticket: string): Promise<Disposable | TicketHeld> => {
    const claim = claims.claim(environment, ticket)
    if ('reason' in claim) return claim
    // Lässt sich der Stand nicht lesen, startet nichts: Es könnte jemand am Ticket arbeiten.
    const held = await autopilot.ticketHeld(environment, ticket).catch(() => true)
    if (!held) return claim
    claim.dispose()
    return { reason: 'held' }
  }
}
