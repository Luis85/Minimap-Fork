# 77: inbox startet und weckt Turns über den Harness

**What to build:** `inbox` startet die Turns der Zustellung und hält oder weckt Hintergrund-Sessions über Operationen der Sessions statt über `core.agentProvider`. Das Auffrischen der Werkzeugsätze gehört zur Operation zum Fortsetzen.

**Type:** task

**Blocked by:** agenten-zugriff/48, agent-harness/13, agent-harness/11, sessions/73, sessions/85

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 161, 162, 183

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (2 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `inbox`: `agentProvider`, `sessionTools`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md).

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Jede Methode, die eine Erweiterung bisher über eines der Glieder aus dem Hinweis rief, ist eine Operation im Katalog (Bereich Sessions mit Harness) und steht unter `calls` in den Daten der Erweiterung (E162, E183). Ein Handler ruft das Tor mit dem Aufrufer seiner Anfrage; nur Arbeit ohne Aufrufer (Takt, Start, Beobachter) läuft als `plugin` (E161). Welche Operation welchen Eintrag ersetzt und welches Ticket sie baut, steht in Abschnitt 9 der Einordnung; eine Operation, die dort nicht steht, legt dieses Ticket nicht an, sie steht als Frage unter `## Comments`.
  - Prüfung: critical · Test je Operation mit dem Aufrufer der Anfrage (Fenster und `minimap-agent`) und mit einem Takt als `plugin`; Test: Eine Operation außerhalb von `calls` wird abgewiesen · manual
- [ ] Das Fortsetzen einer gestoppten Session frischt ihre Werkzeugsätze selbst auf; `inbox` ruft dafür nichts mehr.
  - Prüfung: standard · Test: gestoppte Session fortsetzen, Werkzeugsatz aktuell · manual
- [ ] Jeder Turn der Zustellung läuft durch den Harness und steht im Register der Läufe.
  - Prüfung: critical · Test: Zustellung, danach ein Eintrag je Turn im Register · manual
- [ ] Die 2 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `inbox`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
