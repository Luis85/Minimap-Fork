# 382: Was zu einem Chat gehört, hat eine saubere Ablage

**What to build:** Alles, was Minimap zu einem Chat merkt, liegt nach einer Regel ab, und mit dem Chat verschwindet auch der Rest.

**Type:** refactor

**Status:** ready-for-agent

Verwandt: 375 (jeder Chat einzeln gespeichert), 381 (jede Ablage messbar), [Plan Persistenz](../../architecture/specs/persistenz.md)

## Anlass

Der Nutzer, 29.12.2026: „wir wollen vor dem merge einen sauberen stand und saubere datenstrukturen haben. Beauftrage diesen Improvement und Polishing auch noch“.

## Befund (Code gelesen, Projektleitung, 29.12.2026)

- #372 bringt gegenüber `main` 14 neue Dateien im Profil. Ihre Formate sind noch nicht auf `main`; jetzt lassen sie sich am billigsten ändern. Am Server des Nutzers sind einige schon in Benutzung.
- **Ein Chat, viele Dateien:** Weckungen, Verknüpfungen, Lesestand, Favorit, Gruppe, Reihenfolge, wartende Nachrichten, gegebene Erlaubnisse und Zuordnung zum Board liegen je in einer eigenen Datei (`chat-wakes`, `chat-links`, `chat-reads`, `session-favorites`, `chat-groups`, `chat-order`, `held-messages`, `native-allowed-by`, `board-sessions`), dazu `native-owner-options` schon auf `main`.
- **Vermischte Schlüssel:** `chat-reads.json` hält unter `since` eine Zeitangabe neben den Kennungen der Chats.
- **Aufräumen, zu prüfen:** Eine gemeinsame Stelle, die beim Löschen eines Chats alle diese Einträge entfernt, habe ich nicht gefunden.
- **Uneinheitlich:** Teils prüft ein Schema die ganze Datei, teils einzelne Einträge von Hand; nicht jedes Format nennt eine Formatnummer.

## Weg

1. **Zuerst ein Entwurf des Architekten,** eine Tabelle: Bestand, wem er gehört (Chat, Projekt, Profil), Schlüssel, Aufbewahrung, wer schreibt, wohin. Er entscheidet, was in die Ablage je Chat aus 375 gehört, was getrennt bleibt und warum. Nicht jede Datei muss verschwinden; Reihenfolge und Gruppen gehören zu keinem einzelnen Chat.
2. Dann der Umbau, nach 375 und 381, in eigenem Push.

## Abnahmekriterien

- [ ] Der Entwurf steht hier im Ticket, mit Begründung für jeden Bestand, der getrennt bleibt.
  - Prüfung: standard · Review durch Architekt und Projektleitung · standard
- [ ] Jede der neuen Dateien folgt einer Form: Formatnummer, ein Schema, Kennungen und Angaben zur Datei getrennt.
  - Prüfung: standard · Test, der alle neuen Bestände abdeckt · standard
- [ ] Wird ein Chat endgültig gelöscht, bleibt zu ihm in keinem Bestand etwas liegen. Archivieren behält alles.
  - Prüfung: critical · Test über alle Bestände; ein neuer Bestand ohne Aufräumen macht ihn rot · standard
- [ ] Scheitert ein Teil beim Löschen oder Ändern, bleibt kein halber Stand, der später etwas auslöst, etwa eine Weckung.
  - Prüfung: critical · Test mit Fehler an jeder Stelle · standard
- [ ] Der Bestand des Nutzers wird übernommen: Weckungen, Verknüpfungen, Lesestand, Favoriten und Reihenfolge sind danach dieselben. Vorher liegt eine Sicherung daneben; umgeschaltet wird erst mit seinem Ja.
  - Prüfung: critical · Probe an einer Kopie · standard
- [ ] Erlaubnisse werden beim Umzug nie weiter als vorher; fehlt oder bricht ein Eintrag, gilt keine Erlaubnis.
  - Prüfung: critical · Test und unabhängige Prüfung · standard

## Nicht dabei

Alte Bestände, die es schon auf `main` gibt, außer sie hängen am Löschen eines Chats. Sie folgen dem Plan Persistenz.

## Comments

- 29.12.2026, Projektleitung: Beauftragt, vor dem Merge von #372.
