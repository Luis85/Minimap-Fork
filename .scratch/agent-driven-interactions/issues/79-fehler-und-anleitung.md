# 79: Fehler und Anleitung sagen, was zu tun ist

**What to build:** Der Agent kommt mit `docs` und den Fehlern von `check` ohne Raten zur gültigen Datei.

**Type:** task

**Status:** needs-triage

Plan: [Diagramme ohne laufende App](../specs/diagramme-ohne-app.md), Abschnitt „Erprobung“.

## Abnahmekriterien

- [ ] Ein unbekanntes Feld heißt auch so und steht mit seinem Namen und den erlaubten Feldern im Fehler, nicht nur als `form`.
- [ ] Fehler zu Sicht, Teil und Endpunkt nennen die gültigen Werte; `outside_boundary` nennt die Grenze der Sicht und die des Teils.
- [ ] `docs c4` nennt die Grenzregel für component, code und dynamic, und das Beispiel zeigt `view` und `focus` in einem Schritt.
- [ ] Die Anleitung rät zu höchstens 8 Teilen je Sicht und 7 Beteiligten je Ablauf und zu einer Übersicht ohne Fokus.
- [ ] Ein Aufruf an sich selbst gibt keinen Hinweis `relation_cycle`.
- [ ] SKILL.md nennt, wie lange `story` etwa braucht.
