# 08: Abweichungen speichern, zusammensetzen und zurücksetzen, mit `claudeSafeMode`

**What to build:** Abweichungen der Richtlinienwerte und Zusatzargumente je Weg in `userData/cli-calls.json`, gelesen mit Valibot, wirken über die Zusammensetzung auf jeden Start und auf die Vorschau; Zurücksetzen je Wert und je Anbieter; `claudeSafeMode` zieht in den Eintrag `safe-mode`.

**Type:** task

**Blocked by:** 03, 04, 05, 06, 07

**Status:** needs-triage — wartet auf die Arbeit an `claudeSafeMode` (Schlüssel in `SETTINGS`, ohne Ticket in diesem Zweig)

## Abnahmekriterien

- [ ] Das Schema von `cli-calls.json` (aus 07) bekommt `paths`; ein ungültiger Eintrag fällt weg und steht als `cli-calls.invalid` im Protokoll, der Rest wirkt; eine Abweichung auf einen unbekannten oder jetzt festen Eintrag wirkt nicht.
  - Prüfung: standard · Tests mit kaputter und alter Datei unter `fixtures/cli-aufrufe/` · manual
- [ ] Ändern, Entfernen und Zurücksetzen je Richtlinienwert, „Alle zurücksetzen“ je Anbieter; danach ist der Aufruf wieder genau die Vorgabe.
  - Prüfung: standard · Test: nach Zurücksetzen gleich der Aufzeichnung aus 02–06 · manual
- [ ] Zusatzargumente als Liste je Weg, vor `--` und vor dem Prompt; ein Treffer auf einen Protokolleintrag oder Wert je Aufruf wird beim Speichern mit `flag-locked` abgewiesen; ein Flag, das `--help` nicht nennt, ergibt beim Start `flag-unknown`.
  - Prüfung: standard · Tests je Grund · manual
- [ ] `preview(pathId)` nimmt dieselbe Zusammensetzung wie der Start; Werte je Aufruf als Platzhalter, Tokens gekürzt.
  - Prüfung: review · Test: Vorschau mit eingesetzten Werten gleich dem gestarteten Aufruf · manual
- [ ] Schreiben nur aus dem Fenster (`clients: ['window']`); Erweiterungs-Host, CLI `minimap` und Agenten-API werden abgewiesen.
  - Prüfung: review · Test des Vertrags je Art der Verbindung · manual
- [ ] Migration von `claudeSafeMode`: ohne Eintrag in `cli-calls.json` gilt der alte Schlüssel beim ersten Lesen, danach nur `cli-calls.json`; Eintrag in `docs/breaking-changes.md`.
  - Prüfung: standard · Test: Datei mit `claudeSafeMode: true` ergibt `--safe-mode` in den Wegen, die es heute setzen · manual
- [ ] Eine Änderung wirkt auf den nächsten Start; laufende Prozesse bleiben unberührt. Ein Grund hält einen Autopilot- oder Inbox-Lauf an und steht als Wort am Lauf.
  - Prüfung: standard · Test mit laufendem Fake-Prozess und unbeaufsichtigtem Lauf · manual

## Comments
