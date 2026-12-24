# 83: design-studio: `report_result` als Operation, Werkzeug im Prozess über `session-tools`

**What to build:** Das Werkzeug `report_result` einer aus dem Studio gestarteten Session wird eine Operation, die das Studio zum Katalog beiträgt; für die Schleife von Ollama bietet es das Werkzeug über die bestehende Fähigkeit `session-tools` an. `interactions` findet die Session eines Prototyps über eine lesende Operation des Studios.

**Type:** task

**Blocked by:** agenten-zugriff/48, agenten-zugriff/41, design-studio/30, design-studio/31

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 161, 162, 183

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (4 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `design-studio`: `ports.studioTool`, `cli`, `localTools`; `interactions`: `studioProfile`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). `studio.reportResult` und `studio.sessionOf` sind Vorschläge der Einordnung nach E146 (Abschnitt 9, Lücke L10).

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] `report_result` ist die Operation `studio.reportResult` des Studios im Server `minimap`; das Tor kennt den Aufrufer am Token, die Zuordnung über die PID einer Session (`cli.listAgents`) entfällt.
  - Prüfung: critical · Test: Aufruf mit dem Token einer Session und mit einem fremden Token · manual
- [ ] Die Fähigkeit `session-tools` trägt auch ein Werkzeug im Prozess; das Studio bietet `report_result` darüber an, solange es läuft.
  - Prüfung: standard · Test mit der Schleife von Ollama und dem Schalter des Studios · manual
- [ ] `interactions` liest über die Operation `studio.sessionOf` des Studios, welcher Session ein Prototyp zugeordnet ist; das Dokument `studioProfile` liest nur das Studio.
  - Prüfung: standard · Test der Operation mit dem Aufrufer der Anfrage · manual
- [ ] Die 4 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `design-studio`, `interactions`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
