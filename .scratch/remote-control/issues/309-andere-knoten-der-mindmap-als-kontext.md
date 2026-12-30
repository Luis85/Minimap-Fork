# 309: Die Mindmap zeigt auch Verknüpftes, ein Tipp fügt es als Kontext hinzu

**What to build:** Neben Sessions zeigt die Mindmap, womit sie verknüpft sind, etwa Pull Requests und Tickets. Ein Tipp auf einen solchen Knoten hängt ihn als Kontext an die Nachricht; die zuletzt gewählte Session bleibt aktiv.

**Type:** task

**Blocked by:** 308

**Status:** ready-for-agent

Meldung: FB-112 · Verwandt: 71, 238 (Verknüpfungen), 246 (Einträge aus Minimap anhängen), 255 (erstellte Seiten), 274

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „wenn das aktive element keine session ist, bleibt die zuletzt gewählte session aktiv und der node wird zum kontext zugefügt“

**Nutzen:** Man zeigt auf der Karte, worüber man spricht, statt es zu beschreiben oder zu suchen.

## Befund

**Belegt** (nur gelesen):

- Die Mindmap kennt heute nur Sessions als Knoten. In 274 hat der Nutzer am 27.12.2026 entschieden, dass sie zunächst genügt und ein größerer Graph ein eigenes Ticket wäre. Das ist es, im kleinsten nützlichen Umfang.
- Verknüpfungen je Session gibt es (238): Ticket, Feature, Epic, Pull Request, Branch, Worktree, Arbeitsstand.
- Einträge aus Minimap gehen schon als Kontext mit einer Nachricht mit, höchstens zehn (246). Die Suche bietet dafür Sessions, Tickets samt Features und Epics sowie Dateien. Ob Pull Requests als Eintrag mitgehen können, ist vor dem Bau zu klären.

## Abnahmekriterien

- [ ] Pull Requests, Tickets, Features und Epics, mit denen eine Session der Karte verknüpft ist, stehen als eigene, kleinere Knoten an ihr. Teilen sich Sessions ein Ziel, steht es einmal da.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Ein Tipp darauf fügt es sichtbar als Kontext am Eingabefeld hinzu. Die aktive Session ändert sich nicht. Ein zweiter Tipp nimmt es wieder heraus.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Der Kontext geht mit der nächsten Nachricht an die aktive Session, genau einmal, und ist danach leer. Wechselt man vorher die Session, bleibt er bei der, für die man ihn gewählt hat.
  - Prüfung: critical · Komponententest
- [ ] Der Agent bekommt den Eintrag wie nach 246: Der Rechner liest ihn beim Senden neu und prüft, ob das Gerät ihn sehen darf. Gibt es ihn nicht mehr, sagt das Feld das, und der Text bleibt.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Die Knoten lassen sich ausblenden, und die Wahl bleibt am Gerät. Mit 100 Sessions und ihren Verknüpfungen bleibt die Karte am iPhone flüssig.
  - Prüfung: standard · Messung am iPhone · Nutzer
- [ ] Ein Knoten lässt sich auch öffnen, etwa durch langes Drücken und für Vorleser über eine eigene Aktion.
  - Prüfung: standard · Komponententest
- [ ] Beim Zusammenführen sind diese Knoten nicht wählbar.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: Annahme zum Umfang: nur, was mit einer Session der Karte verknüpft ist, ohne Branches, Worktrees und Dateien, sonst wird die Karte unlesbar. Erstellte Seiten (255) und Arbeitsstände könnten später folgen.
- 27.12.2026, Projektleitung: Freigegeben, nach 248: Erst steht fest, welche Sessions die Karte behält, dann kommen weitere Knoten dazu. Der Umfang bleibt wie angenommen, ohne Branches, Worktrees und Dateien. Ob Pull Requests als Eintrag mitgehen können, klärt die Umsetzung vor dem Bau und meldet es, falls es deutlich größer wird.
- 27.12.2026, Projektleitung: **Sprache, vom Nutzer entschieden:** Auch in Chat und Mindmap heißt es „Arbeit“ statt „PR“ oder „Pull Request“, wie im Backlog (323). Das gilt für alle Beschriftungen aus diesem Ticket; Wörter in Anführungszeichen oben sind entsprechend zu lesen. Den genauen Wortlaut zeigt der Clickdummy.
