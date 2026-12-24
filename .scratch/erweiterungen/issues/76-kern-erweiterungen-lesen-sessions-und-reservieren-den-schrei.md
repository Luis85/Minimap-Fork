# 76: Kern-Erweiterungen lesen Sessions und reservieren den Schreiber über den Katalog

**What to build:** `harness-details`, `git`, `design-studio` und `inbox` lesen Sessions, Züge und Belege über Operationen des Session-Kerns; Git belegt eine Arbeitskopie vor dem Schreiben über die Schreibreservierung.

**Type:** task

**Blocked by:** agenten-zugriff/48, sessions/72, sessions/73, sessions/71, sessions/80, sessions/83, sessions/88

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137

**Anforderungen:** A10, A24

Einträge, die dieses Ticket entfernt (6 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `harness-details`: `nativeSessions`; `git`: `nativeSessions`, `list`, `worktreeHolds`; `design-studio`: `list`; `inbox`: `list`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md).

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Jede Methode, die eine Erweiterung bisher über eines der Glieder aus dem Hinweis rief, ist eine Operation im Katalog (Bereich Sessions); die Erweiterung ruft das Tor als Art `plugin`. Fehlt eine Operation, weil kein Eintrag des Fenstervertrags sie trägt, legt dieses Ticket sie an, mit der Stufe, die die Einordnung des Bereichs für gleichartige Einträge nennt.
  - Prüfung: critical · Test je Operation mit einem Aufrufer der Art `plugin`; neu angelegte Operationen stehen unter `## Comments` · manual
- [ ] Git belegt die Arbeitskopie für die Dauer einer schreibenden Aktion über die Schreibreservierung (A24); schreibt dort eine native Session, antwortet die Aktion mit einem geschlossenen Grund.
  - Prüfung: critical · Test mit einer schreibenden nativen Session · manual
- [ ] `harness-details` ändert keinen Zustand des Kerns mehr ohne Operation: Aufbewahrung und Aufräumen gespeicherter Züge sind schreibende Operationen, das Kürzen der Einträge aus `relations()` entfällt.
  - Prüfung: critical · Test der Operationen; kein Schreiben auf ein gelesenes Objekt im Diff · manual
- [ ] Was einen Worktree hält (Sessions, Shells, Start, Vorbereitung), liest Git über eine Operation; eine freie Session beendet es über `sessions.end`.
  - Prüfung: standard · Test mit einem gehaltenen und einem freien Worktree · manual
- [ ] Die 6 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `harness-details`, `git`, `design-studio`, `inbox`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
