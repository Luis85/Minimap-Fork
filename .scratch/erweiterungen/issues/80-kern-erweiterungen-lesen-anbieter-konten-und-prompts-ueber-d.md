# 80: Kern-Erweiterungen lesen Anbieter, Konten und Prompts über den Katalog

**What to build:** `git` und `inbox` lesen Richtlinie, Anbieter, Konten und Prompttexte über Operationen statt über `core`; der Commit-Vorschlag von Git läuft als Lauf mit einem Turn über den Harness.

**Type:** task

**Blocked by:** agenten-zugriff/48, kosten/21, kosten/22, agent-harness/14, agent-harness/13, app-rahmen/128, git/17

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 119, 137

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (8 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `git`: `setupAllowed`, `unattendedAccount`, `claudeCalls`, `prompts`; `inbox`: `policy`, `providers`, `unattendedAccount`, `prompts`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Prompttexte liest heute der Eintrag `prompts.texts` des Fenstervertrags (Gruppe EI-2 in [Einstellungen](../../architecture/research/einordnung/c-einstellungen.md)).

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Jede Methode, die eine Erweiterung bisher über eines der Glieder aus dem Hinweis rief, ist eine Operation im Katalog (Bereiche Anbieter und Prompts); die Erweiterung ruft das Tor als Art `plugin`. Fehlt eine Operation, weil kein Eintrag des Fenstervertrags sie trägt, legt dieses Ticket sie an, mit der Stufe, die die Einordnung des Bereichs für gleichartige Einträge nennt.
  - Prüfung: critical · Test je Operation mit einem Aufrufer der Art `plugin`; neu angelegte Operationen stehen unter `## Comments` · manual
- [ ] Der Commit-Vorschlag startet über den Harness (agent-harness/14); `git` startet kein `claude -p` mehr selbst.
  - Prüfung: critical · Test: Vorschlag anfordern, ein Eintrag im Register der Läufe · manual
- [ ] Die Regeln des Ordners um einen Turn der Inbox (Richtlinie, gesperrtes Konto, Automatik) prüft das Tor; `inbox` legt sie nicht mehr selbst um den Turn.
  - Prüfung: critical · Test: Turn in einem Ordner ohne Vertrauen startet nicht · manual
- [ ] Ob „Vorbereiten“ Befehle aus dem Repo ausführen darf, liest Git aus der Richtlinie des Ordners über eine Operation; ohne Antwort gilt nein.
  - Prüfung: critical · Test mit unlesbarer Richtlinie · manual
- [ ] Die 8 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `git`, `inbox`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
