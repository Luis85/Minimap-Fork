/**
 * Die ausdrückliche Neuzuordnung einer Seite an eine andere Session (Q36,
 * architektur.md Speicher und Konflikte). Die Seite überlebt ihre Session;
 * wer sie neu zuordnet, nimmt dem bisherigen Empfänger das Antwortrecht.
 *
 * Kein alter Auftrag geht stillschweigend über: Der neue Besitzer liest erst
 * ab `handedOverAt`. Steht dem alten Besitzer noch etwas aus, verlangt die
 * Übergabe eine ausdrückliche Wahl (`carry`); nur mit ihr gehen die
 * unzugestellten Ereignisse mit derselben `eventId` an den neuen Besitzer.
 * Schon zugestellte Ereignisse bleiben beim alten.
 */
import type { SessionId } from '../brands'
import { isFinal, type Interaction } from './interaction'
import { refuse, type Refusal } from './reasons'

export function handOver(
  interaction: Interaction,
  sessionId: SessionId,
  carry: boolean
): Interaction | Refusal<'closed' | 'expired' | 'conflict'> {
  if (interaction.state === 'expired') return refuse('expired')
  if (isFinal(interaction.state)) return refuse('closed')
  if (interaction.owner.sessionId === sessionId) return refuse('conflict', '/sessionId')
  const undelivered = interaction.events.length > interaction.acknowledged
  if (undelivered && !carry) return refuse('conflict', '/carry')
  return {
    ...interaction,
    owner: { ...interaction.owner, sessionId },
    revision: interaction.revision + 1,
    // Ohne Ausstehendes ist die Bestätigung das Ende der Ereignisse, mit Mitnahme beginnt der neue Besitzer dort.
    handedOverAt: interaction.acknowledged
  }
}
