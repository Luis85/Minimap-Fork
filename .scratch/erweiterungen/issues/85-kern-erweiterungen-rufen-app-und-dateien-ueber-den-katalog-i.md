# 85: Kern-Erweiterungen rufen App und Dateien über den Katalog: Inventar, Umgebungen, Vorschau

**What to build:** `design-studio` liest das Inventar der Laufzeit, `interactions` die zuletzt geöffneten Umgebungen und `git` zeigt eine Datei eines Worktrees in der Vorschau, je über eine Operation statt über `core`.

**Type:** task

**Blocked by:** agenten-zugriff/48, app-rahmen/126, app-rahmen/127, dateien/93, dateien/94, git/13, dateien/97

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 121, 137

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (3 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `design-studio`: `studioInventory`; `interactions`: `opener`; `git`: `previews`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md).

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Jede Methode, die eine Erweiterung bisher über eines der Glieder aus dem Hinweis rief, ist eine Operation im Katalog (Bereiche App und Dateien); die Erweiterung ruft das Tor als Art `plugin`. Fehlt eine Operation, weil kein Eintrag des Fenstervertrags sie trägt, legt dieses Ticket sie an, mit der Stufe, die die Einordnung des Bereichs für gleichartige Einträge nennt.
  - Prüfung: critical · Test je Operation mit einem Aufrufer der Art `plugin`; neu angelegte Operationen stehen unter `## Comments` · manual
- [ ] Git zeigt eine Datei eines Worktrees über die Operation der Vorschau nur lesend im Fenster; ohne Fenster antwortet sie `no-window` (E121).
  - Prüfung: standard · Test mit und ohne Fenster · manual
- [ ] Die 3 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `design-studio`, `interactions`, `git`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
