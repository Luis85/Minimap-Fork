# 128: Chats ziehen nach SQLite um

**What to build:** Verläufe liegen je Chat in SQLite, Neues wird angehängt. Der Bestand wird aus einer Kopie übernommen, verglichen und erst dann umgeschaltet.

**Type:** task

**Blocked by:** remote-control/375

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md)

Herkunft: Wahl des Architekten vom 29.12.2026, gelesen am Stand `5cb9607a57`. SQLite bleibt der Zielweg für die Chats, aber nicht unverändert so, wie [agent-providers/08](../../agent-providers/issues/08-speicherport.md) und [09](../../agent-providers/issues/09-migration.md) gebaut sind: Ihr Speicher führt auch Sessions, Aliase und Beziehungen, das Register bleibt aber eines (`session-register.json`). Der Vorschlag aus dem Hauptprojekt, je Chat eine Datei zu schreiben (remote-control/375), ist der Zwischenschritt davor.

Brauchbar aus agent-providers/08 und 09 bleiben Ereignisse, Inhalte, der Arbeits-Thread, der Ablauf mit Sicherung, Probe und Umschaltung und die Tests. Sinnvoll vor [111](111-session-und-erster-auftrag-entstehen-zusammen.md), weil dort die Reihenfolge des Schreibens festgelegt wird.

**Vor dem Bau nötig:** ein ADR (schreibt der Architekt, nimmt der Nutzer an), das ausdrückliche Ja des Nutzers, weil es um seine Chats geht, und der Abgleich von 09 mit dem heutigen Format (`ownerOptions`, Entwürfe, Verdichtungen, Übergaben, Post).

**Grenze des Rückwegs:** Eine ältere App liest die Datenbank nicht. Sie sieht die Chats bis zum Umzug, nicht die danach.

## Abnahmekriterien

- [ ] Die Übernahme arbeitet an einer Kopie und vergleicht jeden Chat, bevor umgeschaltet wird. Bei einer Abweichung bleibt alles beim Alten, und der Grund steht da.
  - Prüfung: critical · Test mit vollständigem, kaputtem und unbekanntem Bestand · manual
- [ ] Abbruch an jeder Stufe und erneuter Start hinterlassen genau einen gültigen Bestand.
  - Prüfung: critical · Test je Stufe · manual
- [ ] Nie werden beide Speicher zugleich beschrieben. Die JSON-Dateien bleiben als Sicherung liegen und ändern sich nur, wenn der Nutzer etwas löscht.
  - Prüfung: critical · Test vergleicht die Bytes vorher und nachher · manual
- [ ] Löscht der Nutzer einen Chat oder vergisst er einen Ordner, verschwindet der Text auch aus der Sicherung und kommt auf keinem Rückweg wieder.
  - Prüfung: critical · Test: löschen, danach mit der alten Ablage starten · manual
- [ ] Es gibt weiter genau ein Register der Sessions; die Datenbank führt keins.
  - Prüfung: critical · Test und Review · manual
- [ ] Keine Nachricht und keine Freigabe wird durch den Umzug wiederholt.
  - Prüfung: critical · Test zählt die Läufe am Fake-Anbieter · manual
- [ ] Speichern antwortet jetzt verzögert: Vor dem Start eines Laufs wartet Minimap auf das bestätigte Speichern und prüft danach Schreibrecht, Erlaubnis, Verbindung und Beenden noch einmal. Bei Nein startet nichts, und die Nachricht steht noch da.
  - Prüfung: critical · Test je Grund, der sich während des Speicherns ändert (mit remote-control/375 ist das Speichern noch synchron) · manual
- [ ] Mit einem Bestand in echter Größe (Kopie, nie das Original) sind Start, Öffnen eines langen Chats und Sichern gemessen und nicht langsamer als vorher.
  - Prüfung: critical · Messung mit Zahlen im Ticket · manual

## Comments

- 2026-12-29, angelegt vom Delivery Manager auf Vorschlag des Architekten.
- 2026-12-29, Architekt: `migration-source.ts` liest heute die eine alte Datei und muss dafür später die Dateien je Chat lesen (remote-control/375).
