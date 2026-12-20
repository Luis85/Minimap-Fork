# 10: Anwendungsfall 2: Dem Menschen etwas zeigen

**What to build:** Die Aktionen `open_view`, `open_file`, `open_session`, `open_ticket`, `go_back` und `highlight` mit der Stufe „Steuern“, über eine Vertragsnachricht vom Hauptprozess in die Oberfläche, wechselnd oder als Vorschlag nach E5.

**Type:** task

**Blocked by:** 04, 08, 14

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Eingaben als Valibot-Schemas; `open_file` nimmt nur `EntryPath` der Umgebung, sonst `outside-scope`.
  - Prüfung: standard · Test mit Pfad außerhalb und `..` · manual
- [ ] Keine Aktion tippt, sendet, hängt an, setzt fort oder beantwortet eine Freigabe; `open_session` zeigt nur. Ein Lint- oder Vertragstest hält die Menge geschlossen.
  - Prüfung: review · Test zählt die Aktionen gegen die Liste der Spec · manual
- [ ] Wechsel oder Vorschlag nach E5; ein Vorschlag erscheint leise in der Oberfläche mit „Öffnen“, ohne Systemmeldung.
  - Prüfung: standard · Komponententest beider Wege · manual
- [ ] Jede Aktion landet im Verlauf der Oberfläche wie eine des Nutzers, „Zurück“ führt zur Ansicht davor.
  - Prüfung: standard · E2E-Journey: Agent öffnet Board, Nutzer geht zurück · manual
- [ ] Die Aktionen tragen `destructiveHint: false`, `readOnlyHint` fehlt. Gemessen und festgehalten, ob Codex im Modus `writes` nachfragt.
  - Prüfung: review · Live mit Codex CLI, Ergebnis mit Version im Ticket · manual

## Comments

- 2026-12-20 (Prüfung: Spec-Review): Offen für das Steuern: Die Steuerung durch einen Agenten muss die Oberfläche des Zugriffs (Karte der Anfrage, „Vorab erteilt“) ausnehmen, sonst könnte ein Agent sich selbst Zugriff erteilen.
