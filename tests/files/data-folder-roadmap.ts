/**
 * Die Roadmap in den Welten der Probe (agenten-zugriff/65, remote-control/570): Liegt sie im Datenordner, nennt die
 * Antwort nichts daraus. Was sie zählt, prüft `data-folder/roadmap.platform.test.ts`: Ein verborgenes Ticket fehlt auch in
 * den Zahlen.
 */
import type { gateOver, OperationRow } from './data-folder-operations'
import { SECRET_NAME, SECRET_TEXT } from './data-folder-world'

export const roadmapRows = (over: typeof gateOver): Readonly<Record<string, OperationRow>> => ({
  'roadmap.read': {
    files: 'rule',
    probe: () => ({
      stored: { 'docs/ueberblick/roadmap.md': `## Jetzt\n\n### ${SECRET_NAME}\n\n**Warum:** ${SECRET_TEXT}\n` },
      callers: ['minimap-agent', 'external'],
      // Ein fester Pfad: Über dem Datenordner reicht nur ein Verweis hinein.
      situations: ['inside', 'link'],
      call: (world, caller) => over(world).answer('roadmap.read', {}, caller === 'minimap-agent' ? caller : 'external')
    })
  }
})
