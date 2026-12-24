# 85: Kern-Erweiterungen rufen App und Dateien über den Katalog: Inventar, Umgebungen, Vorschau

**What to build:** `design-studio` liest das Inventar der Laufzeit, `interactions` die zuletzt geöffneten Umgebungen und `git` zeigt eine Datei eines Worktrees in der Vorschau, je über eine Operation statt über `core`.

**Type:** task

**Blocked by:** agenten-zugriff/48, app-rahmen/126, dateien/93, dateien/94, git/13, dateien/97

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 121, 137, 161, 162, 183

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (3 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `design-studio`: `studioInventory`; `interactions`: `opener`; `git`: `previews`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). `environments.recent` und das Inventar sind lesend (app-rahmen/126); app-rahmen/127 braucht keiner der drei Einträge und ist deshalb kein Blocker mehr. Belege für `interactions`: `src/main/ipc/plugins/interactions/parts.ts:121-127,224`, `src/main/interaction-mcp/launch.ts:66`, `src/main/interaction-mcp/session-tool.ts:101,133`.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Jede Methode, die eine Erweiterung bisher über eines der Glieder aus dem Hinweis rief, ist eine Operation im Katalog (Bereiche App und Dateien) und steht unter `calls` in den Daten der Erweiterung (E162, E183). Ein Handler ruft das Tor mit dem Aufrufer seiner Anfrage; nur Arbeit ohne Aufrufer (Takt, Start, Beobachter) läuft als `plugin` (E161). Welche Operation welchen Eintrag ersetzt und welches Ticket sie baut, steht in Abschnitt 9 der Einordnung; eine Operation, die dort nicht steht, legt dieses Ticket nicht an, sie steht als Frage unter `## Comments`.
  - Prüfung: critical · Test je Operation mit dem Aufrufer der Anfrage (Fenster und `minimap-agent`) und mit einem Takt als `plugin`; Test: Eine Operation außerhalb von `calls` wird abgewiesen · manual
- [ ] Git zeigt eine Datei eines Worktrees über `preview.show` nur lesend im Fenster; die Operation nimmt die Seite aus dem Aufrufer und antwortet ohne Fenster `no-window` (E121).
  - Prüfung: standard · Test mit und ohne Fenster · manual
- [ ] Das Inventar der Laufzeit einer Umgebung ist die lesende Operation `app.inventory` (Stufe `see`). Dieses Ticket legt sie an, weil kein Eintrag des Fenstervertrags sie trägt (Lücke L6 der Einordnung).
  - Prüfung: standard · Test der Operation; `catalog.list` nennt sie · manual
- [ ] `interactions` ruft `environments.recent` beim Start einer Session mit dem Aufrufer des Starts und beim Abgleich der Werkzeuge, der keinen Aufrufer hat, als `plugin` (E161); trägt der Aufrufer seine Umgebung selbst, entfällt der Aufruf.
  - Prüfung: critical · Test je Weg: Start mit einem Aufrufer mit und ohne Umgebung, Abgleich als `plugin` · manual
- [ ] Die 3 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `design-studio`, `interactions`, `git`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
