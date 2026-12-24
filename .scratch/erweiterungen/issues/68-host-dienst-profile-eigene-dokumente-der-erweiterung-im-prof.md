# 68: Host-Dienst `profile`: eigene Dokumente der Erweiterung im Profil

**What to build:** Ein Dienst `profile` gibt jeder Erweiterung ihre eigenen Dokumente im Profil, je App oder je Ordner, mit Schema gelesen. Neun getypte Profil-Ports des Kerns fallen aus der Erlaubnisliste.

**Type:** task

**Blocked by:** 57, 40

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (9 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `git`: `reviewProfile`; `extension-development`: `extensionProfile`; `design-studio`: `studioProfile`; `studio-assistants`: `research`; `inbox`: `inboxProfile`, `autopilotDecisions`, `autopilotQuestions`; `interactions`: `interactionProfile`; `pull-requests`: `prProfile`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). erweiterungen/40 entscheidet vorher, ob der Port `autopilotQuestions` bleibt. Dass `inbox` das Dokument `reviewProfile` und `interactions` das Dokument `studioProfile` mitliest, lösen 81 und 83 über Operationen. Die Erhebung hat nicht geprüft, ob jede der neun Dateien ohne Umzug unter den Dienst passt; passt eine nicht, steht das unter `## Comments`.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] `profile.document(name, schema, per)` liest und speichert ein Dokument im Namensraum der Erweiterung; ein ungültiger Inhalt fällt auf die Vorgabe des Schemas.
  - Prüfung: standard · Test mit beschädigter Datei · manual
- [ ] Eine Erweiterung erreicht kein Dokument einer anderen.
  - Prüfung: critical · Test: Zugriff auf ein fremdes Dokument wird abgewiesen · manual
- [ ] Die Dateien bleiben, wo sie liegen: Eine Tabelle im Host ordnet Name und Pfad zu, kein Umzug, kein Wert geht verloren.
  - Prüfung: critical · Test mit einem Profil unter `fixtures/`: Inhalt vor und nach der Umstellung gleich · manual
- [ ] Die 9 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `git`, `extension-development`, `design-studio`, `studio-assistants`, `inbox`, `interactions`, `pull-requests`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
