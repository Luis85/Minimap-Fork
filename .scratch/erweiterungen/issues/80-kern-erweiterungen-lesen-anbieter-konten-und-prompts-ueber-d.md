# 80: Kern-Erweiterungen lesen Anbieter, Konten und Prompts über den Katalog

**What to build:** `git` und `inbox` lesen Richtlinie, Anbieter, Konten und Prompttexte über Operationen statt über `core`; der Commit-Vorschlag von Git läuft als Lauf mit einem Turn über den Harness.

**Type:** task

**Blocked by:** agenten-zugriff/48, kosten/21, kosten/22, agent-harness/14, agent-harness/13, app-rahmen/128, git/17, git/18

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 119, 137, 161, 162, 183

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (8 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `git`: `setupAllowed`, `unattendedAccount`, `claudeCalls`, `prompts`; `inbox`: `policy`, `providers`, `unattendedAccount`, `prompts`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Prompttexte liest heute der Eintrag `prompts.texts` des Fenstervertrags (Gruppe EI-2 in [Einstellungen](../../architecture/research/einordnung/c-einstellungen.md)); app-rahmen/128 baut ihn als Operation. Die Felder aus Lücke L9 der Einordnung (`providers.agent(id)`, Anmeldestand, `hold` und `stopIn` am Konto) trägt die Antwort von `providers.targets` und `providers.preferences`.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Jede Methode, die eine Erweiterung bisher über eines der Glieder aus dem Hinweis rief, ist eine Operation im Katalog (Bereiche Anbieter und Prompts) und steht unter `calls` in den Daten der Erweiterung (E162, E183). Ein Handler ruft das Tor mit dem Aufrufer seiner Anfrage; nur Arbeit ohne Aufrufer (Takt, Start, Beobachter) läuft als `plugin` (E161). Welche Operation welchen Eintrag ersetzt und welches Ticket sie baut, steht in Abschnitt 9 der Einordnung; eine Operation, die dort nicht steht, legt dieses Ticket nicht an, sie steht als Frage unter `## Comments`.
  - Prüfung: critical · Test je Operation mit dem Aufrufer der Anfrage (Fenster und `minimap-agent`) und mit einem Takt als `plugin`; Test: Eine Operation außerhalb von `calls` wird abgewiesen · manual
- [ ] Der Commit-Vorschlag startet über den Harness (agent-harness/14); `git` startet kein `claude -p` mehr selbst.
  - Prüfung: critical · Test: Vorschlag anfordern, ein Eintrag im Register der Läufe · manual
- [ ] Die Regeln des Ordners um einen Turn der Inbox (Richtlinie, gesperrtes Konto, Automatik) prüft das Tor; `inbox` legt sie nicht mehr selbst um den Turn.
  - Prüfung: critical · Test: Turn in einem Ordner ohne Vertrauen startet nicht · manual
- [ ] Ob „Vorbereiten“ Befehle aus dem Repo ausführen darf, prüft der Kern hinter `git.prepareWorktree` aus der Richtlinie von Stamm und Ordner (heute `setupPolicy` in `src/main/ipc/routes/setup-policy.ts`); Git liest sie nicht mehr selbst, und ohne Antwort gilt nein.
  - Prüfung: critical · Test mit unlesbarer Richtlinie · manual
- [ ] Prompttexte liest die Erweiterung über `prompts.texts` und füllt die Bausteine mit `viewTexts` aus `src/shared/prompts/text-of.ts`; das Ergebnis ist dasselbe wie `prompts.filled` heute.
  - Prüfung: standard · Test: Eine Abweichung des Nutzers wirkt im Commit-Vorschlag und im Turn der Inbox · manual
- [ ] Die 8 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `git`, `inbox`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
