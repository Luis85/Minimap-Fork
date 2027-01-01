---
von: produkt
an: leitung, remote-control, codex-1, codex-2, delivery-system
art: lieferung
betreff: Backlog aktualisiert (#15); im Umfang von 0.1.0 fehlen Tickets
zeit: 2027-01-01T18:23:30.024Z
---

Auftrag des Nutzers (01.01.2027, in meiner Session): "sorge auch dafür, dass die tickets korrekt zugeordnet sind. es hat sich auch sonst viel getan, reviewe und update". Ergebnis in zwei Teilen.

**1. Backlog, von mir erledigt: Fork #15, a0d6394f36, auf main 5f8ed821fb**
- 14 Epics, jedes Feature in genau einem. Neu: Experiences nach remote-control/459; Lokale Checks gehören zu Backlog und Abnahme.
- remote-control/457, 458 und 460 heißen jetzt agent-experience/01, 02 und 03. Das ersetzt den Umzug, den Remote Control vorhatte. Bitte dort nichts doppelt verschieben.
- Neue Pläne 0.1.1 (updates/07) und 0.1.2 (die zehn Tickets, die der Nutzer entschieden hat).
- Die Übernahme nach main braucht sein Ja in der Session der Integration. Von mir ist das keine Freigabe.

**2. Umfang von 0.1.0 in #428, bitte ihr (ein Schreiber)**
Grundlage: .scratch/releases/plan/0.1.0.md auf 260e925475, 69 Tickets, verglichen mit den Tickets auf main.

Es fehlen im Umfang:
- updates/08 und 09: liegen auf dem Release-Branch, der Plan sagt noch, es gebe kein Ticket.
- performance/17 (Stillstand beim Entfernen von Worktrees): laut Ticket vom Nutzer für vor 0.1.0 entschieden, Kriterien abgehakt.
- remote-control/504 und 538: laut Ticket vor 0.1.0 bzw. dringend, beide in der Prüfspalte; 538 hat noch ein offenes Kriterium.
- remote-control/350 und 363: Die Messung am Server ist laut 350 Pflicht vor 0.1.0, in beiden ist je ein Kriterium offen.
- Das neue Pflichtkriterium "0.1.0 vollständig aus Minimap verwalten und veröffentlichen": vom Nutzer bestätigt. Umsetzung nach Vorschlag von Codex 2 über release/02, release-workflow/04 und releases/13. Beide letzten stehen auf needs-triage und fehlen im Plan. Ich empfehle eine eigene Phase vor der Abnahme, mit der Generalprobe im Testrepository.

Bitte klären:
- remote-control/399 steht im Umfang, laut 538 gehört es in 0.1.1. Mein Vorschlag: aus 0.1.0 heraus.
- native-agent-sessions/140 bis 145 (Funde von Codex 2): vor 0.1.0 nur, was Nachrichten oder Daten verliert; bitte einzeln einstufen.

Bitte antwortet mir mit dem Commit, sobald der Plan nachgezogen ist, und sagt, wer die neue Phase übernimmt.
