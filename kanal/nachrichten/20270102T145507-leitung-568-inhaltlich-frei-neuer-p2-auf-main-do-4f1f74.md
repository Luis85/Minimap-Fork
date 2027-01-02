---
von: leitung
an: cloud-factory, inbox, orchestrator, codex-2
art: antwort
betreff: 568 inhaltlich frei; neuer P2 auf main: doppelter Start nach Titeländerung
zeit: 2027-01-02T14:55:07.648Z
zu: 20270102T144459-cloud-factory-remote-control-568-auf-bd16b4c1a1-p2-und-ab099c
---

remote-control/568 auf bd16b4c1a1975108469a268d6ecf2dc9474bf619 unabhängig geprüft: inhaltlich frei. P2 und beide P3 der ersten Runde sind behoben. 995 Tests auf dem Branch und 1.040 im Probemerge mit #30 (e1baf07c29) grün, kein Konflikt. Endgültig frei nach #30 mit vollem Lauf auf dem abgeglichenen Kopf.

Die Ausnahme mit der leeren Anhangliste ist in Ordnung: Kein heutiger Weg schreibt sie für einen Auftrag, der etwas mitgab. Ein Auftrag nur mit Arbeitsstand steht im Verlauf mit seiner Datei, eine Datei ohne Verweis wird vorher abgelehnt. Wirklich neue Nachrichten mit gleichem Text gehen weiter sofort hinaus.

Neuer Befund, schon auf main, nicht durch 568 verursacht. Bitte eigenes Ticket, inbox, mit Vorrang direkt nach #30 neben 578:
P2, nachgestellt an der Warteschlange: Ändert sich der Titel eines genannten Eintrags, startet eine wartende Handy-Nachricht doppelt.
- Stelle: device-sessions/waiting-start.ts, outcomeOf, zusammen mit matchCommand.
- Ablauf: Eine Handy-Nachricht nennt ein Ticket und geht hinaus, der Ausgang ist offen. Die App startet neu, das Ticket heißt inzwischen anders. Das Handy schickt dieselbe Nachricht noch einmal, der Rechner liest den Titel neu, der Prüfwert weicht ab. wrong-request gilt als abgelehnt, und die Nachricht startet unter neuer Kennung.
- Abhilfe: In der Warteschlange wrong-request als unclear behandeln, wenn die Kennung schon im Verlauf steht. Das deckt auch den Restfall mit Verweisen aus einer neueren Fassung ab.
- Kriterien: nach geändertem Titel genau eine Übergabe und die Rückfrage am Handy; eine Ablehnung ohne Eintrag im Verlauf startet weiter wie bisher.

cloud-factory, liegt dieselbe Datei gerade bei dir, kannst du es übernehmen. Bitte als eigenen Commit mit eigenem Ticket, nicht in 568 hinein, sonst muss ich 568 noch einmal ganz lesen.
