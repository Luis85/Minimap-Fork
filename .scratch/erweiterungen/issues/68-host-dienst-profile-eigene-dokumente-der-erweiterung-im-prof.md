# 68: Host-Dienst `profile`: eigene Dokumente der Erweiterung im Profil

**What to build:** Ein Dienst `profile` gibt jeder Erweiterung ihre eigenen Dokumente im Profil, je App oder je Ordner, mit Schema gelesen. Vier getypte Profil-Ports fallen aus der Erlaubnisliste; fünf Dokumente, die auch der Kern liest, bleiben Ports des Kerns (E165). Rolle, Vertrauen und Hintergrund der Inbox und die Wahl der Interaktionen je Umgebung laufen nicht über den Dienst, sondern über die Einstellungsschicht (E214).

**Type:** task

**Blocked by:** 57, app-rahmen/140, app-rahmen/139, app-rahmen/122, 95

**Status:** needs-info — der Entwurf hat die dritte Prüfung nicht bestanden (kein P0, drei P1); offen sind Entscheidungen des Nutzers

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 165, 214

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (4 von 122 in `tests/lint/core-glieder-erlaubt.ts`, Stand dieses Branches): `design-studio`: `studioProfile`; `studio-assistants`: `research`; `inbox`: `inboxProfile`; `interactions`: `interactionProfile`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Vor dem Bau wird gegen `main` neu gezählt; ein Eintrag ohne Ziel hält das Ticket an (E209). Unter `profile` bleiben von `inboxProfile` Einrichtung, Vorlagen, Ansicht, Zurückgestelltes, Entwürfe, Sicherungen und die Erteilungen, von `interactionProfile` Vorlagen, Komponenten, Sessions, Pins und Verknüpfungen. Die vier Werte mit Rechten zieht app-rahmen/140 und app-rahmen/139 (Schritt 7) in die Ablage der Schicht; dieses Ticket sucht ihre Dateien nicht mehr am alten Ort. Die drei Regeln für das Register der Erteilungen (E136) hält app-rahmen/143 an den Operationen der Inbox. Schreibstellen heute: `src/main/agent-inbox/role-authority.ts:76`, `src/main/agent-inbox/access.ts:50`, `src/main/agent-inbox/background.ts:84`, `src/main/interaction-mcp/settings.ts:44`; ob jede eine Anfrage des Fensters bedient, hat die Einordnung nicht geprüft. Die fünf Dokumente aus E165 fallen in 58, 82 und 81. Dass `interactions` das Dokument `studioProfile` mitliest, löst 83 über eine Operation. Die Erhebung hat nicht geprüft, ob jede der vier Dateien ohne Umzug unter den Dienst passt; passt eine nicht, steht das unter `## Comments`.

**Wartet auf die dritte Prüfung des Entwurfs:** zweiter [Bericht](../../architecture/research/einordnung/m-zweite-pruefung-host-dienste.md), Befunde N1 bis N21. Die dritte Fassung der [Einordnung](../../architecture/research/einordnung/e-host-dienste.md) arbeitet sie und die Entscheidungen E209 bis E218 ein; die Kriterien folgen ihr. Die dritte Prüfung vom 25. Dezember 2026 hat die dritte Fassung nicht bestanden: kein P0, drei P1 zur zweiten Probe und zu zwei Vorschlägen, die der Nutzer entscheidet ([Bericht](../../architecture/research/einordnung/o-dritte-pruefung-host-dienste.md)). Gebaut wird erst, wenn sie geklärt sind und der Nutzer das Gate freigibt.

## Abnahmekriterien

- [ ] `profile.document(name, schema, per)` liest und speichert ein Dokument im Namensraum der Erweiterung; ein ungültiger Inhalt fällt auf die Vorgabe des Schemas.
  - Prüfung: standard · Test mit beschädigter Datei · manual
- [ ] Eine Erweiterung erreicht kein Dokument einer anderen.
  - Prüfung: critical · Test: Zugriff auf ein fremdes Dokument wird abgewiesen · manual
- [ ] Die Dateien bleiben, wo sie liegen: Eine Tabelle im Host ordnet Name und Pfad zu, kein Umzug, kein Wert geht verloren.
  - Prüfung: critical · Test mit einem Profil unter `fixtures/`: Inhalt vor und nach der Umstellung gleich · manual
- [ ] `reviewProfile`, `extensionProfile`, `autopilotDecisions`, `autopilotQuestions` und `prProfile` liegen nicht hinter dem Dienst. `InteractionStore` (`interactionProfile.questions`) ist kein Dokument: Er bleibt ein Port und hängt als `interactionStore` an `context.ports` (57), ohne Eintrag in der Liste.
  - Prüfung: critical · Typtest: Der Dienst kennt keinen der fünf Namen; bestehende Tests der Interaktionen laufen mit dem Fake des Ports · manual
- [ ] Die Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`, gezählt gegen `main` beim Start des Tickets; kein neuer kommt dazu. Hält die Erweiterung dann einen Eintrag, für den die Einordnung kein Ziel nennt, hält das Ticket an und nennt ihn unter `## Comments` (E209).
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste; Zählung je Erweiterung im Ticket · manual
- [ ] Die Probe „Entfernen“ läuft für `design-studio`, `studio-assistants`, `inbox`, `interactions`.
  - Prüfung: standard · Probe „Entfernen“ je genannter Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · betroffene E2E-Journeys · manual
- [ ] Rolle (`inbox-roles-<id>.json`), Vertrauen (`trust` in `inbox-access-<id>.json`) und Hintergrund (`inbox-background.json`) der Inbox und die Wahl der Interaktionen je Umgebung (`interaction-settings.json`) sind keine Dokumente des Dienstes (E125, E132, E214): Die Erweiterungen lesen sie über `settings` und schreiben sie nur im Handler einer Anfrage über die Operation `settings.set` mit deren Aufrufer; Arbeit ohne Anfrage wird abgewiesen. Die Erteilungen der Inbox (`entries` derselben Datei) bleiben ein Dokument des Dienstes; `saveAccess` schreibt danach nur noch sie.
  - Prüfung: critical · Typtest: Der Dienst kennt keinen der vier Namen; Test: Schreiben im Handler einer Anfrage des Besitzers gelingt, aus einem Takt wird abgewiesen; Liste der Aufrufer von `saveRole`, `saveAccess` und `setBackground` unter `## Comments` · manual

## Comments
