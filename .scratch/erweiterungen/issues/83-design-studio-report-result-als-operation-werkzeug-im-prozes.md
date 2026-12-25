# 83: design-studio: `report_result` als Operation, Werkzeug im Prozess über `session-tools`

**What to build:** Das Werkzeug `report_result` einer aus dem Studio gestarteten Session wird eine Operation, die das Studio zum Katalog beiträgt; für die Schleife von Ollama bietet es das Werkzeug über die bestehende Fähigkeit `session-tools` an. `interactions` findet die Session eines Prototyps über eine lesende Operation des Studios.

**Type:** task

**Blocked by:** agenten-zugriff/48, agenten-zugriff/41, design-studio/30, design-studio/31, 95

**Status:** needs-info — der Entwurf hat die dritte Prüfung nicht bestanden (kein P0, drei P1); offen sind Entscheidungen des Nutzers

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 161, 162, 183

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (4 von 122 in `tests/lint/core-glieder-erlaubt.ts`, Stand dieses Branches): `design-studio`: `ports.studioTool`, `cli`, `localTools`; `interactions`: `studioProfile`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Vor dem Bau wird gegen `main` neu gezählt; ein Eintrag ohne Ziel hält das Ticket an (E209). `design-studio.reportResult` und `design-studio.sessionOf` sind Vorschläge der Einordnung nach E146 (Abschnitt 9, Lücke L10); eine beigetragene Operation muss mit der Kennung der Erweiterung beginnen (`src/shared/plugins/define.ts:255` auf #351).

**Wartet auf die dritte Prüfung des Entwurfs:** zweiter [Bericht](../../architecture/research/einordnung/m-zweite-pruefung-host-dienste.md), Befunde N1 bis N21. Die dritte Fassung der [Einordnung](../../architecture/research/einordnung/e-host-dienste.md) arbeitet sie und die Entscheidungen E209 bis E218 ein; die Kriterien folgen ihr. Die dritte Prüfung vom 25. Dezember 2026 hat die dritte Fassung nicht bestanden: kein P0, drei P1 zur zweiten Probe und zu zwei Vorschlägen, die der Nutzer entscheidet ([Bericht](../../architecture/research/einordnung/o-dritte-pruefung-host-dienste.md)). Gebaut wird erst, wenn sie geklärt sind und der Nutzer das Gate freigibt.

## Abnahmekriterien

- [ ] `report_result` ist die Operation `design-studio.reportResult` des Studios im Server `minimap`; das Tor kennt den Aufrufer am Token, die Zuordnung über die PID einer Session (`cli.listAgents`) entfällt.
  - Prüfung: critical · Test: Aufruf mit dem Token einer Session und mit einem fremden Token · manual
- [ ] Die Fähigkeit `session-tools` trägt auch ein Werkzeug im Prozess; das Studio bietet `report_result` darüber an, solange es läuft.
  - Prüfung: standard · Test mit der Schleife von Ollama und dem Schalter des Studios · manual
- [ ] `interactions` liest über die Operation `design-studio.sessionOf` des Studios, welcher Session ein Prototyp zugeordnet ist; das Dokument `studioProfile` liest nur das Studio. Ist das Studio aus, antwortet die Operation mit `extension-off`, und `interactions` läuft weiter.
  - Prüfung: standard · Test der Operation mit dem Aufrufer der Anfrage; Test mit dem Schalter des Studios · manual
- [ ] Die Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`, gezählt gegen `main` beim Start des Tickets; kein neuer kommt dazu. Hält die Erweiterung dann einen Eintrag, für den die Einordnung kein Ziel nennt, hält das Ticket an und nennt ihn unter `## Comments` (E209).
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste; Zählung je Erweiterung im Ticket · manual
- [ ] Die Probe „Entfernen“ läuft für `design-studio`, `interactions`.
  - Prüfung: standard · Probe „Entfernen“ je genannter Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · betroffene E2E-Journeys · manual

## Comments
