---
stage: build
---

# 10: Nach einem Absturz beim Löschen noch einmal zählen

**What to build:** Bevor das Aufräumen beim Start einen Rest `.loeschen-<Kennung>` entfernt, zählt es die Änderungen; gibt es welche oder ist der Stand unbekannt, bleibt der Ordner und erscheint als verwaist.

**Type:** task

**Status:** ready-for-agent

Anlass: [Retro zu PR #278](../../../docs/retros/pr-claude-sandbox-projekt-9ca4c4-ef5e7c0.md). Die Lücke ist dort beschrieben; der Code steht in `src/main/sandbox/remainders.ts`.

Entscheidung: Die Markierung hält fest, dass das Löschen feststeht (Zustimmung des Nutzers oder letztes Zählen ohne Änderung). Nur dann bringt der nächste Start einen Rest ohne Blick zu Ende. Sonst zählt er erst; bei Änderungen oder unbekanntem Stand kommt die Sandbox an ihren Platz zurück und steht als verwaist auf der Startseite.

## Abnahmekriterien

- [ ] Endet die App zwischen dem Umbenennen und dem letzten Zählen, bleibt danach Gespeichertes erhalten
  - Prüfung: critical · Test bricht genau dort ab und startet neu · manual
- [ ] Ein Rest, dessen Löschen der Nutzer bestätigt hatte, geht beim nächsten Start weiter ohne Rückfrage
  - Prüfung: standard · beide Wege im Test unterschieden · manual
- [ ] Der Abschnitt „Löschen ohne Rückfrage“ in `docs/sandbox-loeschen.md` nennt die Lücke nicht mehr
  - Prüfung: review · Text gegen Code · manual

## Comments
