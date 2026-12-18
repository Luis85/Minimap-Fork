# 61: Clickdummy Import-Dialog

**What to build:** Ein Clickdummy unter `prototype/anforderungen-importieren/` mit dem Dialog „Anforderungen importieren“: Quelle wählen, Felder, Typ-Zuordnung, Status-Zuordnung, Vorschau mit Zählern und Ergebnis ([Spec](../specs/anforderungen-importieren.md), Entscheidungen 3, 4, 10, 12).

**Type:** prototype

**Status:** needs-triage

## Abnahmekriterien

- [ ] Der Dialog zeigt je gefundenem Typ und Status die Anzahl und ein Auswahlfeld; die Vorschau zählt Epics, Features, Tickets, übersprungen, ohne Elternteil, nicht gefunden und doppelte Namen, jeweils als Wort.
  - Prüfung: review · Durchgeklickt im Clickdummy · studio
- [ ] Das Ergebnis nennt geschaffene und gescheiterte Dateien und führt zum Feature Backlog.
  - Prüfung: review · Durchgeklickt im Clickdummy · studio
- [ ] Keine erklärenden Hinweissätze; alle Texte aus dem Katalog, Deutsch und Englisch.
  - Prüfung: review · Texte gelesen · studio
- [ ] Der Nutzer hat den Clickdummy abgenommen; Änderungen stehen in der Spec.
  - Prüfung: critical · Abnahme durch den Nutzer · manual

## Comments

- 18.12.2026: Clickdummy unter [prototype/anforderungen-importieren/](../prototype/anforderungen-importieren/README.md) (Commits fd08e7bf7, a8c35e408, 6a6e1562e), vom Nutzer abgenommen. Abweichungen zur Spec stehen im README: Menü „⋯“ in der Kopfzeile neu, Vorschau als eigener Schritt, Problemlisten schon in der Vorschau (höchstens zehn), zusätzliche Zeilen „schon importiert“ und „ohne Feature“.
