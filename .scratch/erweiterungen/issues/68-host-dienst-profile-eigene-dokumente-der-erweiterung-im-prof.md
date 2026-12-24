# 68: Host-Dienst `profile`: eigene Dokumente der Erweiterung im Profil

**What to build:** Ein Dienst `profile` gibt jeder Erweiterung ihre eigenen Dokumente im Profil, je App oder je Ordner, mit Schema gelesen. Vier getypte Profil-Ports fallen aus der Erlaubnisliste; fünf Dokumente, die auch der Kern liest, bleiben Ports des Kerns (E165).

**Type:** task

**Blocked by:** 57

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 165

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (4 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `design-studio`: `studioProfile`; `studio-assistants`: `research`; `inbox`: `inboxProfile`; `interactions`: `interactionProfile`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Die fünf Dokumente aus E165 fallen in 58, 82 und 81. Dass `interactions` das Dokument `studioProfile` mitliest, löst 83 über eine Operation. Die Erhebung hat nicht geprüft, ob jede der vier Dateien ohne Umzug unter den Dienst passt; passt eine nicht, steht das unter `## Comments`.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] `profile.document(name, schema, per)` liest und speichert ein Dokument im Namensraum der Erweiterung; ein ungültiger Inhalt fällt auf die Vorgabe des Schemas.
  - Prüfung: standard · Test mit beschädigter Datei · manual
- [ ] Eine Erweiterung erreicht kein Dokument einer anderen.
  - Prüfung: critical · Test: Zugriff auf ein fremdes Dokument wird abgewiesen · manual
- [ ] Die Dateien bleiben, wo sie liegen: Eine Tabelle im Host ordnet Name und Pfad zu, kein Umzug, kein Wert geht verloren.
  - Prüfung: critical · Test mit einem Profil unter `fixtures/`: Inhalt vor und nach der Umstellung gleich · manual
- [ ] `reviewProfile`, `extensionProfile`, `autopilotDecisions`, `autopilotQuestions` und `prProfile` liegen nicht hinter dem Dienst. `InteractionStore` (`interactionProfile.questions`) ist kein Dokument: Er bleibt ein Port und hängt als `interactionStore` an `context.ports` (57), ohne Eintrag in der Liste.
  - Prüfung: critical · Typtest: Der Dienst kennt keinen der fünf Namen; bestehende Tests der Interaktionen laufen mit dem Fake des Ports · manual
- [ ] Die 4 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `design-studio`, `studio-assistants`, `inbox`, `interactions`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
