# 66: Host-Dienste `platform` und `appFiles`, Grund des Endes: Git und extension-development ohne technische Einträge

**What to build:** `platform` nennt die Kennung der Plattform, `appFiles` die Pfade in App-Daten und App-Ordner, und der Bereich einer Erweiterung sagt, ob er wegen Abschalten oder Beenden endet. `files` nimmt als Wurzel auch die Antwort eines Ordnerdialogs. Was Git heute über `platform` von der Git-Installation erfährt, wird ein eigener Port.

**Type:** task

**Blocked by:** 65

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 138, 163

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (10 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `git`: `registry`, `system`, `scopes`, `platform`; `extension-development`: `appFiles`, `files`, `platform`, `registry`, `system`, `quitting`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Belege für den Port von Git: `src/main/ipc/plugins/git/routes/git-actions.ts:75,106`, `routes/git-bar-routes.ts:22`; Signatur in Abschnitt 3 der Einordnung (`platform`).

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] `platform` nennt die Kennung der Plattform. `appFiles` (`file`, `bundled`, `info`) gibt es nur für Kern-Erweiterungen (E137).
  - Prüfung: standard · Typtest; Test mit dem Fake des Ports · manual
- [ ] Der Bereich der Erweiterung nennt beim Ende den Grund `quit` oder `switched-off`, ohne Anforderung. `extension-development` lässt beim Beenden die Grant-Dateien stehen und schreibt nur beim Abschalten `switched-off`.
  - Prüfung: standard · Test je Grund · manual
- [ ] `files` nimmt die Antwort von `system.chooseFolder` als Wurzel der Art `chosen`; sie endet mit dem Bereich des Aufrufers und wird nicht gespeichert. Ein Pfad, den kein Dialog geliefert hat, wird abgewiesen (E138).
  - Prüfung: critical · Test mit gewähltem und mit freiem Pfad; Test: Bereich endet, Wurzel wird abgewiesen · manual
- [ ] `gitSupport.check`, `gitSupport.onChange` und `gitTerminal` ruft Git über den eigenen Port `gitHost` an `context.ports` (57); `platform` trägt nur `id`. Die Liste bekommt dafür keinen Eintrag.
  - Prüfung: standard · Typecheck; Test der Git-Leiste mit dem Fake des Ports · manual
- [ ] Die 10 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `git`, `extension-development`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
