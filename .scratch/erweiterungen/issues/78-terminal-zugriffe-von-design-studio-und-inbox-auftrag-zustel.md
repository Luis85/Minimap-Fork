# 78: Terminal-Zugriffe von design-studio und inbox: Auftrag zustellen, Session leihen

**What to build:** Zwei Kern-Erweiterungen erreichen Terminals heute über `core.terminals`: `design-studio` tippt einen Verweis in die Eingabe einer laufenden Session, `inbox` leiht eine Session für Hintergrundarbeit und trennt ihr Terminal. Diese Zugriffe gehen danach über Operationen des Session-Kerns. Den Eintrag des Systemmonitors entfernt vorher die zweite Probe (E218).

**Type:** task

**Blocked by:** agenten-zugriff/48, sessions/69, sessions/71, sessions/77, sessions/79, sessions/92, sessions/93, design-studio/39, 95

**Status:** needs-info — der Entwurf hat die dritte Prüfung nicht bestanden (kein P0, drei P1); offen sind Entscheidungen des Nutzers

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 92, 117, 127, 137, 161, 211, 216, 218, 194

**Anforderungen:** A10, A24

Einträge, die dieses Ticket entfernt (2 von 122 in `tests/lint/core-glieder-erlaubt.ts`, Stand dieses Branches): `design-studio`: `terminals`; `inbox`: `terminals`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Vor dem Bau wird gegen `main` neu gezählt; ein Eintrag ohne Ziel hält das Ticket an (E209). Den Weg nennt die Einordnung in Abschnitt 9 (Lücken L2 und L3) und Abschnitt 10. Entschieden ist: Der Katalog bekommt `sessions.typePrompt` (E194), nur für den Besitzer nach E86 (E211), und der Kern hält den Auftrag; einen gespeicherten Aufrufer gibt es nicht (E216). Belege: `src/main/ipc/plugins/design-studio/studio-handoffs.ts:116-119,150-158`, `src/main/studio/handoff-queue.ts:5-9,162-180`. design-studio/39 baut in Schritt 9 noch mit `terminals.beginPrompt`; dieses Ticket ersetzt den Weg. Beim Nutzer liegt Vorschlag V12 der Einordnung: ob ein gehaltener Auftrag mit dem Fenster endet, das ihn gesendet hat (heute hält der Lauf der App, `handoff-queue.ts:5-9`).

**Wartet auf die dritte Prüfung des Entwurfs:** zweiter [Bericht](../../architecture/research/einordnung/m-zweite-pruefung-host-dienste.md), Befunde N1 bis N21. Die dritte Fassung der [Einordnung](../../architecture/research/einordnung/e-host-dienste.md) arbeitet sie und die Entscheidungen E209 bis E218 ein; die Kriterien folgen ihr. Die dritte Prüfung vom 25. Dezember 2026 hat die dritte Fassung nicht bestanden: kein P0, drei P1 zur zweiten Probe und zu zwei Vorschlägen, die der Nutzer entscheidet ([Bericht](../../architecture/research/einordnung/o-dritte-pruefung-host-dienste.md)). Gebaut wird erst, wenn sie geklärt sind und der Nutzer das Gate freigibt.

## Abnahmekriterien

- [ ] `design-studio` stellt einen Auftrag über `sessions.typePrompt` zu: Der Handler von `studioHandoffs.send`, `apply` und `deliver` schreibt „Wartet“ ins Journal und ruft die Operation über `context.call` mit dem Aufrufer seiner Anfrage. Der Kern hält den Auftrag, bis das Terminal frei ist, und tippt mit der Tippsperre; das Studio hat keinen eigenen Takt mehr, der tippt, und ruft `terminals.beginPrompt` nicht mehr (E194, E216).
  - Prüfung: critical · Test: Senden aus dem Fenster in eine belegte Session, der Auftrag wird getippt, sobald sie frei ist; Test der Tippsperre; Suche nach `beginPrompt` im Haupt-Teil ohne Treffer · manual
- [ ] Zustellen kann nur der Besitzer nach E86 (E211): Ein Auftrag, den ein Agent mit `control` anlegt (E127), steht im Journal, bis der Mensch ihn im Fenster zustellt. Nach „gesendet“ oder einem Grund schreibt das Studio „Gesendet“ oder „Zurückgehalten“; Zurückhalten und Verwerfen beenden den wartenden Aufruf, und der Kern tippt nicht mehr. Nach einem Neustart gilt ein „Wartet“ als „Zurückgehalten“, bis der Mensch zustellt; das Journal bekommt kein Feld für den Aufrufer (E216).
  - Prüfung: critical · Test je Art von Aufrufer; Test: zurückhalten und verwerfen während des Wartens; Test vor und nach einem Neustart · manual
- [ ] `inbox` leiht eine Session für Hintergrundarbeit über `sessions.lease` und übernimmt ein Terminal über `sessions.takeOver`, ohne dass zwei Prozesse in sie schreiben (A24). Die Leihe endet mit dem Signal, das der Aufruf mitgibt, spätestens mit der Erweiterung, nie erst mit einem Fenster.
  - Prüfung: critical · Test mit einer Session, an der ein Terminal hängt; Test: Signal endet, Leihe fällt · manual
- [ ] Die Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`, gezählt gegen `main` beim Start des Tickets; kein neuer kommt dazu. Hält die Erweiterung dann einen Eintrag, für den die Einordnung kein Ziel nennt, hält das Ticket an und nennt ihn unter `## Comments` (E209).
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste; Zählung je Erweiterung im Ticket · manual
- [ ] Die Probe „Entfernen“ läuft für `design-studio`, `inbox`.
  - Prüfung: standard · Probe „Entfernen“ je genannter Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · betroffene E2E-Journeys · manual

## Comments
