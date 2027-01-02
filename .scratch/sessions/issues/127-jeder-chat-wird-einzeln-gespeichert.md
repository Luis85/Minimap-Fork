# 127: Jeder Chat wird einzeln gespeichert

**What to build:** Der Port `NativeHistory` speichert einen Chat, statt bei jeder Sicherung alle zu ersetzen. Die Datei bleibt JSON.

**Type:** refactoring

**Blocked by:** 105, 110

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md)

Herkunft: Wahl des Architekten vom 29.12.2026, gelesen am Stand `5cb9607a57`. SQLite bleibt der Zielweg für die Chats, aber nicht unverändert so, wie [agent-providers/08](../../agent-providers/issues/08-speicherport.md) und [09](../../agent-providers/issues/09-migration.md) gebaut sind: Ihr Speicher führt auch Sessions, Aliase und Beziehungen, das Register bleibt aber eines (`session-register.json`). Der Vorschlag aus dem Hauptprojekt, je Chat eine Datei zu schreiben (remote-control/375), ist der Zwischenschritt davor.

Heute schreibt jede Sicherung alle Chats neu (`saveNative`), und ein einziger kaputter oder unbekannter Wert macht alle unlesbar (`decodeNative`). Der Nutzer hat am 29.12.2026 entschieden, dass getrennte Chats vor dem Merge von #372 kommen: remote-control/375 baut den Port und dahinter eine Datei je Chat. Dieses Ticket hält fest, was danach noch offen ist.

## Abnahmekriterien

- [ ] Der Port kennt „diesen Chat speichern“ und „diesen Chat löschen“; kein Aufrufer übergibt mehr alle Chats.
  - Prüfung: standard · Typen und Konformität des Ports · manual
- [ ] Der Start eines Laufs wartet auf das bestätigte Speichern seiner Nachricht. Scheitert es, startet er nicht, und die Nachricht steht noch da.
  - Prüfung: critical · Test mit gescheitertem und verzögertem Speichern · manual
- [ ] Ein älterer Stand überholt nie einen neueren, auch nicht bei zwei Chats und verzögerten Antworten.
  - Prüfung: critical · Test mit vertauschten Antworten · manual
- [ ] Beenden, Abmelden, Update und Absturz verlieren höchstens, was vor dieser Änderung auch verloren ging (250 ms).
  - Prüfung: critical · Test je Fall · manual
- [ ] Ist ein Chat nicht lesbar, bleiben die anderen lesbar. Der kaputte Stand bleibt erhalten und wird genannt, nie überschrieben.
  - Prüfung: critical · Test mit kaputtem und unbekanntem Wert · manual

## Comments

- 2026-12-29, angelegt vom Delivery Manager auf Vorschlag des Architekten.
- 2026-12-29, nach der Entscheidung des Nutzers angepasst: Gebaut wird mit remote-control/375 in #372. Nach dem Merge die Kriterien dagegen prüfen.
