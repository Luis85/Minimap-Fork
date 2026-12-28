# 90: Sessions: abzweigen, archivieren, verdichten und endgültig löschen

**What to build:** Ein Aufrufer mit `control` zweigt eine native Session ab und verdichtet den Verlauf. Archivieren, Wiederherstellen und endgültiges Löschen löst nur der Nutzer aus.

**Type:** task

**Blocked by:** agenten-zugriff/54, workflow-board/68, 89, 126, agenten-zugriff/40

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 75, 76, 114, 146, 97, 107, 178, 186, 374, 378, 383

**Anforderungen:** A2, A4, A11, A23

Einträge (8): `sessions.archive`, `native.archive`, `native.unarchive`, `native.fork`, `native.compact`, `native.compactAgain`, `native.compactionDone`, `native.deleteHistory`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/b-sessions.md), Gruppe keine (dort „außerhalb“, Hinweis H5). Die Erhebung führt die acht Einträge als „außerhalb“ (E75); E114 macht sie zu eigenen Operationen in Schritt 9, außerhalb des Session-Kerns. Ein Zurücksetzen einer Session gibt es nicht (E178 nimmt `revert` aus E114 heraus): Der Fenstervertrag hat dafür keinen Eintrag (`native.changeFile` mit `revert` nimmt eine Datei zurück, nicht eine Session); dieses Ticket baut dafür keine Operation. Das Merkmal „zerstörend“ bringt agenten-zugriff/40 (E114, E186).

## Abnahmekriterien

- [ ] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
- [ ] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
- [ ] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
- [ ] Abzweigen und Verdichten verlangen `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer; Test mit einem Abbruch mitten im Schreiben · manual
- [ ] Archivieren ist eine Operation für alle Arten von Sessions, mit Wiederherstellen (`sessions.archive`, `native.archive`, `native.unarchive`) und dem Merkmal „nur der Mensch“ (E374). Abzweigen gibt es nur für native Sessions; für eine Terminal-Session antwortet die Operation mit einem geschlossenen Grund.
  - Prüfung: standard · Test je Art von Session · manual
- [ ] Verdichten ist eine Operation; `native.compactAgain` und `native.compactionDone` werden ihre Argumente. Läuft in der Session ein Lauf oder hält ein anderer Aufrufer die Schreibreservierung, antwortet sie mit `session-busy`.
  - Prüfung: critical · Test je Argument; Test mit laufendem Lauf · manual
- [ ] Das endgültige Löschen (`native.deleteHistory`) ist im Katalog als zerstörend und „nur der Mensch“ gekennzeichnet und verlangt `confirmed: true` (E114, E374): Ohne das Feld antwortet es mit einem geschlossenen Grund, und nichts ist gelöscht. Das Gespräch beim Anbieter löscht es nur mit einer eigenen Angabe (E378). Nach einem Abbruch mitten im Löschen ist die Session ganz da oder ganz weg.
  - Prüfung: critical · Test ohne `confirmed`; Test mit einem Abbruch mitten im Löschen; Test liest das Merkmal am Katalogeintrag · manual

## Comments

- 2026-12-28 (Schnitt zu Paket 20): E374 („Archivieren und Löschen nur durch den Nutzer“) ist jünger als E114 (`control`) und geht vor; Archivieren und Löschen tragen darum das Merkmal „nur der Mensch“. Der Architekt bestätigt das. Der Weg im Kern kommt aus 126 (samt der Frage bei einem arbeitenden Chat, E400), Abzweigen ergibt einen Nachfolger (121).
