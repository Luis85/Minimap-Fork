# 79: studio-assistants: das Bündel `assistants` aus zehn Teilen auflösen

**What to build:** `studio-assistants` führt Interviews, Clickdummy, Recherche und Modellvorschläge über Operationen und Host-Dienste statt über ein Bündel aus zehn Teilen des Kerns, das `ipc/routes/all.ts` baut.

**Type:** task

**Blocked by:** agenten-zugriff/48, agent-harness/13, 80, 78, 67, design-studio/32, design-studio/37, design-studio/35, app-rahmen/128, sessions/92

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 140, 161, 162, 183

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (1 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `studio-assistants`: `assistants`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md).

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Die Züge laufen als Läufe mit einem Turn über den Harness; Anbieter, Richtlinie und Konto des Ordners liest die Erweiterung über Operationen des Bereichs Anbieter, Prompttexte über die Operation der Prompts.
  - Prüfung: critical · Test: Jeder Zug steht im Register der Läufe; Test je gelesener Operation · manual
- [ ] `registry`, `files`, `dialog` und `scopeOf` aus dem Bündel kommen als Anfragekontext und Host-Dienste.
  - Prüfung: standard · Typecheck; `services` in den Daten der Erweiterung · manual
- [ ] Das Leihen einer Session läuft über `sessions.lease`.
  - Prüfung: standard · Test mit einer Session, an der ein Terminal hängt · manual
- [ ] `ipc/routes/all.ts` baut kein Bündel `assistants` mehr.
  - Prüfung: standard · Typecheck; Suche nach dem Bündel ohne Treffer · manual
- [ ] Der Eintrag aus dem Hinweis steht nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `studio-assistants`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
