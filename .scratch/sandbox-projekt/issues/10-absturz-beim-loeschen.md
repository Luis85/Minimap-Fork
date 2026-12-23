# 10: Nach einem Absturz beim Löschen noch einmal zählen

**What to build:** Bevor das Aufräumen beim Start einen Rest `.loeschen-<Kennung>` entfernt, zählt es die Änderungen; gibt es welche oder ist der Stand unbekannt, bleibt der Ordner und erscheint als verwaist.

**Type:** task

**Status:** needs-triage

Anlass: [Retro zu PR #278](../../../docs/retros/pr-claude-sandbox-projekt-9ca4c4-ef5e7c0.md). Die Lücke ist dort beschrieben; der Code steht in `src/main/sandbox/remainders.ts`. Baut auf [PR #278](https://github.com/MichaelKayos/Minimap/pull/278) auf und kann erst nach dessen Merge beginnen.

## Abnahmekriterien

- [ ] Endet die App zwischen dem Umbenennen und dem letzten Zählen, bleibt danach Gespeichertes erhalten
  - Prüfung: critical · Test bricht genau dort ab und startet neu · manual
- [ ] Ein Rest, dessen Löschen der Nutzer bestätigt hatte, geht beim nächsten Start weiter ohne Rückfrage
  - Prüfung: standard · beide Wege im Test unterschieden · manual
- [ ] Der Abschnitt „Löschen ohne Rückfrage“ in `docs/sandbox-loeschen.md` nennt die Lücke nicht mehr
  - Prüfung: review · Text gegen Code · manual

## Comments
