/** Die Sitemap als Daten: Kennung, Name und Stand jeder Ansicht, wie in `../../specs/zielbild/sitemap.md`. */
export type ViewId =
  | 'Z1' | 'Z2' | 'Z3' | 'H1' | 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'C6' | 'C7' | 'C8' | 'I1' | 'I2' | 'I3'
  | 'B1' | 'B2' | 'B3' | 'B4' | 'B5' | 'B6' | 'B7' | 'E1' | 'E2' | 'E3' | 'E4' | 'E5' | 'E6' | 'F1' | 'F2'

export type Stand = 'heute' | 'beschlossen' | 'geplant'

/** Name, Stand, übergeordnete Ansicht und ein Gegenstand, mit dem sie sich zeigen lässt. */
export const views: Record<ViewId, { name: string; stand: Stand; up?: ViewId; sample?: string }> = {
  Z1: { name: 'Koppeln', stand: 'heute' },
  Z2: { name: 'Warten auf den Rechner', stand: 'geplant', up: 'Z1' },
  Z3: { name: 'Zugriff beendet', stand: 'geplant' },
  H1: { name: 'Projektauswahl', stand: 'beschlossen' },
  C1: { name: 'Chats · Liste', stand: 'heute', up: 'H1' },
  C2: { name: 'Chats · Karte', stand: 'geplant', up: 'C1' },
  C3: { name: 'Chat', stand: 'heute', up: 'C1', sample: 'index' },
  C4: { name: 'Neuer Chat', stand: 'heute', up: 'C1' },
  C5: { name: 'Entwurf einer Idee', stand: 'heute', up: 'C3', sample: 'adresse' },
  C6: { name: 'Pfad', stand: 'geplant', up: 'C3', sample: 'filter' },
  C7: { name: 'Draft-PR anlegen', stand: 'geplant', up: 'C3', sample: 'adresse' },
  C8: { name: 'Mehr zum Chat', stand: 'heute', up: 'C3', sample: 'suche' },
  I1: { name: 'Inbox · Liste', stand: 'heute', up: 'H1' },
  I2: { name: 'Unterhaltung', stand: 'heute', up: 'I1', sample: 'i1' },
  I3: { name: 'Über Git teilen', stand: 'geplant', up: 'I1' },
  B1: { name: 'Backlog · Arbeitsstände', stand: 'heute', up: 'H1' },
  B2: { name: 'Pull Request', stand: 'heute', up: 'B1', sample: 'p41' },
  B3: { name: 'Backlog · Feature-Backlog', stand: 'geplant', up: 'H1' },
  B4: { name: 'Epic oder Feature', stand: 'geplant', up: 'B3', sample: 'f1' },
  B5: { name: 'Backlog · Planung', stand: 'geplant', up: 'H1' },
  B6: { name: 'Ticket', stand: 'geplant', up: 'B4', sample: 't2' },
  B7: { name: 'PR planen', stand: 'geplant', up: 'B5' },
  E1: { name: 'Einstellungen', stand: 'heute', up: 'H1' },
  E2: { name: 'Agenten', stand: 'heute', up: 'E1' },
  E3: { name: 'Agent', stand: 'heute', up: 'E2', sample: 'triage' },
  E4: { name: 'Watcher', stand: 'geplant', up: 'E1' },
  E5: { name: 'Ereignis wählen', stand: 'geplant', up: 'E4' },
  E6: { name: 'Watcher einrichten', stand: 'geplant', up: 'E4', sample: 'ticket.created' },
  F1: { name: 'Feedback-Chat', stand: 'geplant', up: 'E1' },
  F2: { name: 'Issue prüfen', stand: 'geplant', up: 'F1' }
}

export const viewIds = Object.keys(views) as ViewId[]
