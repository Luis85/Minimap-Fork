# 76: Kern-Erweiterungen lesen Sessions und reservieren den Schreiber über den Katalog

**What to build:** `harness-details`, `git`, `design-studio` und `inbox` lesen Sessions, Züge und Belege über Operationen des Session-Kerns; Git belegt eine Arbeitskopie vor dem Schreiben über `sessions.claimFolder`.

**Type:** task

**Blocked by:** agenten-zugriff/48, sessions/72, sessions/73, sessions/71, sessions/80, sessions/83, sessions/88, sessions/92

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 161, 162, 183

**Anforderungen:** A10, A24

Einträge, die dieses Ticket entfernt (5 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `harness-details`: `nativeSessions`; `git`: `nativeSessions`, `list`; `design-studio`: `list`; `inbox`: `list`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Der Eintrag `worktreeHolds` von `git` fällt in 58.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Jede Methode, die eine Erweiterung bisher über eines der Glieder aus dem Hinweis rief, ist eine Operation im Katalog (Bereich Sessions) und steht unter `calls` in den Daten der Erweiterung (E162, E183). Ein Handler ruft das Tor mit dem Aufrufer seiner Anfrage; nur Arbeit ohne Aufrufer (Takt, Start, Beobachter) läuft als `plugin` (E161). Welche Operation welchen Eintrag ersetzt und welches Ticket sie baut, steht in Abschnitt 9 der Einordnung; eine Operation, die dort nicht steht, legt dieses Ticket nicht an, sie steht als Frage unter `## Comments`.
  - Prüfung: critical · Test je Operation mit dem Aufrufer der Anfrage (Fenster und `minimap-agent`) und mit einem Takt als `plugin`; Test: Eine Operation außerhalb von `calls` wird abgewiesen · manual
- [ ] Git belegt die Arbeitskopie für die Dauer einer schreibenden Aktion über `sessions.claimFolder` (A24); schreibt dort eine native Session, antwortet die Aktion mit einem geschlossenen Grund.
  - Prüfung: critical · Test mit einer schreibenden nativen Session · manual
- [ ] `harness-details` ändert keinen Zustand des Kerns mehr ohne Operation: Aufbewahrung und Aufräumen gespeicherter Züge sind die schreibenden Operationen `sessions.retainLogs` und `sessions.pruneLinks`, die dieses Ticket anlegt (Lücke L5 der Einordnung); das Kürzen der Einträge aus `relations()` entfällt.
  - Prüfung: critical · Test der Operationen; kein Schreiben auf ein gelesenes Objekt im Diff · manual
- [ ] Die 5 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `harness-details`, `git`, `design-studio`, `inbox`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
